import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { RefreshCw, Mail, Download, Star } from "lucide-react";
import { toast } from "sonner";
import { generateCertificate, generateQRCode } from "@/lib/certificate";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";
import { supabase } from "@/integrations/supabase/client";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";

// Helper function to wait for all images to load
async function waitForImages(el: HTMLElement): Promise<void> {
  const imgs = Array.from(el.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve(); // Resolve even on error to avoid deadlock
      });
    })
  );
}

// Helper function to wait for fonts to load
async function waitForFonts(): Promise<void> {
  // @ts-ignore
  if (document.fonts && document.fonts.ready) {
    // @ts-ignore
    await document.fonts.ready;
  }
}

// Helper function to convert blob to base64
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]); // Return base64 only (without data:application/pdf;base64,)
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const Certificate = () => {
  const navigate = useNavigate();
  const { userData, photo, selectedOath, language, oathId, setOathId, resetContext } = useOath();
  const [isGenerating, setIsGenerating] = useState(false);
  const [pdfQrCodeUrl, setPdfQrCodeUrl] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string>("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);
  const { secondsLeft } = useIdleTimer(90);

  useEffect(() => {
    if (!userData || !photo || !selectedOath || !language) {
      navigate("/");
      return;
    }

    // Wait a bit for certificate element to render before generating
    const timer = setTimeout(() => {
      generateCert();
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const generateCert = async () => {
    if (!userData || !photo || !selectedOath || !language) return;

    let result: { oathId: string; pdfUrl?: string; verificationUrl?: string } | null = null;

    try {
      // First, ensure certificate element is rendered and visible
      // Wait for element to be available in DOM
      let retries = 0;
      const maxRetries = 10;
      while (!certificateRef.current && retries < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 100));
        retries++;
      }

      if (!certificateRef.current) {
        throw new Error("Certificate element not found. Please refresh the page.");
      }

      setIsGenerating(true);

      // Preload background image to ensure it's ready for capture
      const bgImage = new Image();
      bgImage.src = `${window.location.origin}/images/certificate_bg.png`;
      await new Promise<void>((resolve) => {
        bgImage.onload = () => resolve();
        bgImage.onerror = () => resolve(); // Continue even if fails
        // Timeout after 3 seconds
        setTimeout(() => resolve(), 3000);
      });

      result = await generateCertificate({
        name: userData.name,
        email: userData.email,
        oathText: selectedOath,
        language,
        photo,
      });

      setOathId(result.oathId);
      const certificateUrl = result.pdfUrl || result.verificationUrl;
      setPdfUrl(certificateUrl);

      // Double-check element is still available after API call
      if (!certificateRef.current) {
        throw new Error("Certificate element was removed from DOM. Please refresh the page.");
      }

      toast.info("Preparing certificate for capture...");

      // Wait for fonts and images to load (CRITICAL for proper capture)
      await waitForFonts();

      // Wait a bit more for layout to settle
      await new Promise(resolve => setTimeout(resolve, 500));

      await waitForImages(certificateRef.current);

      // Flush layout with requestAnimationFrame (multiple frames for stability)
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);

      toast.info("Generating visual certificate PDF...");

      // Generate high-quality PNG image from certificate element
      const pngDataUrl = await toPng(certificateRef.current, {
        pixelRatio: 3,
        quality: 1,
        cacheBust: true,
        backgroundColor: "#ffffff",
      });

      console.log("✅ Visual certificate PNG generated");

      // Convert PNG to PDF using jsPDF
      toast.info("Converting to PDF...");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageW = pdf.internal.pageSize.getWidth();   // 210mm
      const pageH = pdf.internal.pageSize.getHeight();  // 297mm

      // Add image to PDF, fitting to A4 page
      pdf.addImage(pngDataUrl, "PNG", 0, 0, pageW, pageH, undefined, "FAST");

      const pdfBlob = pdf.output("blob");
      console.log("✅ Visual certificate PDF generated");

      // Convert PDF blob to base64
      const pdfBase64 = await blobToBase64(pdfBlob);

      // Upload visual certificate PDF to Supabase storage
      toast.info("Uploading certificate PDF...");
      const { data: uploadResult, error: uploadError } = await supabase.functions.invoke(
        "upload-certificate-image",
        {
          body: {
            oathId: result.oathId,
            fileName: `certificate_${result.oathId}.pdf`,
            contentType: "application/pdf",
            base64Data: pdfBase64,
          },
        }
      );

      if (uploadError || !uploadResult?.publicUrl) {
        console.error("Failed to upload certificate PDF:", uploadError);
        throw new Error("Failed to upload certificate PDF");
      }

      const certificatePdfUrl = uploadResult.publicUrl;
      console.log("✅ Certificate PDF uploaded:", certificatePdfUrl);

      // Validate the URL format
      if (!certificatePdfUrl || typeof certificatePdfUrl !== 'string') {
        throw new Error("Invalid certificate PDF URL received from upload");
      }

      // Ensure URL is properly formatted (no double slashes, etc.)
      const cleanPdfUrl = certificatePdfUrl.replace(/([^:]\/)\/+/g, "$1");
      console.log("✅ Cleaned PDF URL:", cleanPdfUrl);

      // Update database with visual PDF URL
      const { error: updateError } = await supabase
        .from("oath_certificates")
        .update({ certificate_url: cleanPdfUrl })
        .eq("oath_id", result.oathId);

      if (updateError) {
        console.error("Failed to update certificate URL in database:", updateError);
      } else {
        console.log("✅ Database updated with visual PDF URL");
      }

      // QR code points to the visual certificate PDF
      const qrCodeUrl = cleanPdfUrl;
      console.log("✅ QR Code URL (visual certificate PDF):", qrCodeUrl);
      console.log("✅ QR Code will point to:", qrCodeUrl);

      const pdfQr = await generateQRCode(qrCodeUrl);
      setPdfQrCodeUrl(pdfQr);
      console.log("✅ QR Code generated successfully");

      setIsGenerating(false);
      toast.success("Certificate generated and uploaded successfully!");

      // Auto-send email if provided
      if (userData.email) {
        // Use verification URL for email (the /verify/{oathId} page)
        const verificationUrl = `${window.location.origin}/verify/${result.oathId}`;
        sendEmail(userData.email, userData.name, result.oathId, verificationUrl);
      }
    } catch (error) {
      console.error("Error generating certificate:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      toast.error(`Failed to generate certificate: ${errorMessage}`);

      // Still show QR code even if certificate generation fails - use verification URL
      // Use oathId from result or state if available
      const fallbackOathId = result?.oathId || oathId;
      if (fallbackOathId) {
        try {
          const fallbackUrl = `${window.location.origin}/verify/${fallbackOathId}`;
          const fallbackQr = await generateQRCode(fallbackUrl);
          setPdfQrCodeUrl(fallbackQr);
        } catch (qrError) {
          console.error("Failed to generate fallback QR code:", qrError);
        }
      }

      setIsGenerating(false);
    }
  };

  const sendEmail = async (email: string, name: string, certOathId: string, verificationUrl: string) => {
    setIsSendingEmail(true);
    try {
      const { error } = await supabase.functions.invoke("send-email", {
        body: {
          email,
          name,
          oathId: certOathId,
          pdfUrl: verificationUrl, // This is actually the verification URL, but email function expects pdfUrl parameter name
        },
      });

      if (error) throw error;
      toast.success("Certificate sent to email!");
    } catch (error) {
      console.error("Error sending email:", error);
      toast.error("Failed to send email");
    } finally {
      setIsSendingEmail(false);
    }
  };


  const handleStarClick = (starValue: number) => {
    setRating(starValue);
  };

  const handleStarHover = (starValue: number) => {
    setHoveredRating(starValue);
  };

  const handleStarLeave = () => {
    setHoveredRating(0);
  };

  const handleSubmitFeedback = async () => {
    if (rating === 0) {
      toast.error("Please select a rating before submitting");
      return;
    }

    if (!oathId) {
      toast.error("Unable to submit feedback. Please try again.");
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      const { error } = await supabase
        .from("feedback")
        .insert({
          oath_id: oathId,
          rating: rating,
        });

      if (error) throw error;

      toast.success("Thank you for your feedback!");
      setFeedbackSubmitted(true);
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast.error("Failed to submit feedback. Please try again.");
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleStartNext = () => {
    resetContext();
    navigate("/");
  };

  return (
    <div className="min-h-screen gradient-nature py-6 px-4 animate-fade-in">
      <IdleTimerDisplay secondsLeft={secondsLeft} />

      {/* Loading Overlay - Show during generation but keep certificate visible */}
      {isGenerating && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-card rounded-2xl p-8 text-center space-y-4 shadow-xl">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xl text-primary font-semibold">
              Generating your certificate...
            </p>
            <p className="text-sm text-muted-foreground">
              Please wait while we create your certificate
            </p>
          </div>
        </div>
      )}

      <div className="max-w-3xl mx-auto space-y-6 pt-16">
        {/* Certificate Display - Using <img> for template (not CSS background) */}
        {/* Keep in DOM during generation so we can capture it, but visually hidden by overlay */}
        <div
          ref={certificateRef}
          className="relative w-full max-w-[650px] aspect-[3/4] rounded-2xl overflow-hidden bg-white shadow-xl mx-auto"
        >
          {/* TEMPLATE LAYER - Background image as actual <img> element */}
          <img
            src="/images/certificate_bg.png"
            alt="Certificate Template"
            className="absolute inset-0 w-full h-full object-cover z-0"
            crossOrigin="anonymous"
          />

          {/* OVERLAYS - All dynamic content */}
          <div className="absolute inset-0 z-10">
            {/* User photo */}
            {photo && (
              <div
                className="absolute rounded-full border-4 border-primary/30 shadow-lg overflow-hidden"
                style={{
                  left: "50%",
                  top: "34%",
                  width: "14%",
                  height: "14%",
                  aspectRatio: "1/1",
                  transform: "translate(-50%, -50%)",
                  borderRadius: "50%",
                }}
              >
                <img
                  src={photo}
                  alt={userData?.name || "User"}
                  crossOrigin="anonymous"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: "center",
                    display: "block",
                    borderRadius: "50%",
                  }}
                />
              </div>
            )}

            {/* Person name */}
            {userData?.name && (
              <div
                className="absolute text-center font-bold text-gray-900"
                style={{
                  left: "50%",
                  top: "53%",
                  width: "80%",
                  transform: "translate(-50%, -50%)",
                  fontSize: "clamp(20px, 4vw, 28px)",
                }}
              >
                {userData.name}
              </div>
            )}

            {/* Pledge text */}
            {selectedOath && (
              <div
                className="absolute text-center text-gray-800"
                style={{
                  left: "50%",
                  top: "68%",
                  width: "85%",
                  transform: "translate(-50%, -50%)",
                  fontSize: "clamp(14px, 2.5vw, 18px)",
                  lineHeight: "1.4",
                  padding: "0 24px",
                  whiteSpace: "pre-wrap",
                }}
              >
                "{selectedOath}"
              </div>
            )}
          </div>
        </div>

        {/* QR Code for PDF Download - Always show */}
        <div className="bg-card rounded-2xl p-6 text-center space-y-4 shadow-lg">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Download className="w-6 h-6 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">
              Scan to Download Certificate
            </h3>
          </div>
          <div className="flex justify-center">
            {pdfQrCodeUrl ? (
              <img
                src={pdfQrCodeUrl}
                alt="Scan to download certificate"
                className="w-48 h-48 border-4 border-primary/20 shadow-lg rounded-xl"
              />
            ) : (
              <div className="w-48 h-48 border-4 border-primary/20 shadow-lg rounded-xl flex items-center justify-center bg-muted">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Use your phone camera to scan this QR code
          </p>
        </div>

        {/* Delivery Status */}
        <div className="bg-card rounded-2xl p-4 space-y-3">
          <h3 className="text-base font-semibold text-foreground">Delivery Status</h3>

          {userData?.email && (
            <div className="flex items-center gap-3 text-sm text-foreground">
              <Mail className="w-5 h-5 text-primary" />
              <span>{isSendingEmail ? "Sending to email..." : `Sent to ${userData.email}`}</span>
            </div>
          )}

          {!userData?.email && (
            <p className="text-sm text-muted-foreground">No email provided for delivery.</p>
          )}
        </div>

        {/* Feedback Section */}
        {!isGenerating && (
          <div className="bg-card rounded-2xl p-6 md:p-8 text-center space-y-6 shadow-lg">
            {!feedbackSubmitted ? (
              <>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-primary">
                    How was your experience?
                  </h3>
                  <p className="text-muted-foreground">
                    Please rate your experience with us
                  </p>
                </div>

                {/* Star Rating */}
                <div className="flex items-center justify-center gap-3 md:gap-4 py-4">
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const displayRating = hoveredRating || rating;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        onClick={() => handleStarClick(starValue)}
                        onMouseEnter={() => handleStarHover(starValue)}
                        onMouseLeave={handleStarLeave}
                        className="transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-full p-1"
                        disabled={isSubmittingFeedback}
                        aria-label={`Rate ${starValue} out of 5 stars`}
                      >
                        <Star
                          className={`w-12 h-12 md:w-16 md:h-16 transition-colors duration-200 ${
                            starValue <= displayRating
                              ? "fill-yellow-400 text-yellow-400"
                              : "fill-gray-300 text-gray-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Rating Text */}
                {rating > 0 && (
                  <p className="text-lg font-semibold text-primary">
                    {rating === 1 && "Poor"}
                    {rating === 2 && "Fair"}
                    {rating === 3 && "Good"}
                    {rating === 4 && "Very Good"}
                    {rating === 5 && "Excellent"}
                  </p>
                )}

                {/* Submit Feedback Button */}
                <Button
                  onClick={handleSubmitFeedback}
                  disabled={rating === 0 || isSubmittingFeedback}
                  className="btn-touch w-full bg-gradient-forest text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingFeedback ? "Submitting..." : "Submit Feedback"}
                </Button>
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-lg font-semibold text-primary">
                  Thank you for your feedback!
                </p>
              </div>
            )}
          </div>
        )}

        {/* Start Next Participant */}
        <Button
          onClick={handleStartNext}
          className="btn-touch w-full bg-primary text-primary-foreground"
        >
          <RefreshCw className="w-5 h-5 mr-2" />
          Start Next Participant
        </Button>
      </div>
    </div>
  );
};

export default Certificate;
