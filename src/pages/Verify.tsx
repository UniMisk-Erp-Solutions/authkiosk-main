import { useParams } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { CheckCircle, XCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { generateQRCode } from "@/lib/certificate";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

interface CertificateData {
  name: string;
  oathText: string;
  language: string;
  createdAt: string;
  photoUrl?: string;
  certificateUrl?: string;
}

const Verify = () => {
  const { oathId } = useParams();
  const [loading, setLoading] = useState(true);
  const [certificateData, setCertificateData] = useState<CertificateData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [certificateImageError, setCertificateImageError] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    verifyOath();
  }, [oathId]);

  const verifyOath = async () => {
    if (!oathId) {
      setError("Invalid oath ID");
      setLoading(false);
      return;
    }

    try {
      const { data, error: queryError } = await supabase
        .from("oath_certificates")
        .select("*")
        .eq("oath_id", oathId)
        .single();

      if (queryError || !data) {
        setError("Certificate not found");
      } else {
        console.log("✅ Certificate data loaded:", {
          name: data.name,
          photoUrl: data.photo_url,
          oathText: data.oath_text,
          language: data.language,
          oathId: data.oath_id,
        });
        setCertificateData({
          name: data.name,
          oathText: data.oath_text,
          language: data.language,
          createdAt: data.created_at,
          photoUrl: data.photo_url,
          certificateUrl: data.certificate_url || undefined,
        });

        // Generate QR code pointing to certificate PDF URL if available, otherwise verification page
        let qrCodeUrl = data.certificate_url;
        
        if (!qrCodeUrl || qrCodeUrl.trim() === '') {
          // Fallback to verification page if certificate URL is not available
          qrCodeUrl = `${window.location.origin}/verify/${data.oath_id}`;
          console.log("⚠️ Certificate URL not found, using verification page for QR code");
        } else {
          // Clean the URL to ensure proper format
          qrCodeUrl = qrCodeUrl.replace(/([^:]\/)\/+/g, "$1");
          console.log("✅ Using certificate PDF URL for QR code");
        }
        
        console.log("✅ QR Code URL:", qrCodeUrl);
        console.log("✅ QR Code will point to:", qrCodeUrl);
        
        const qrCode = await generateQRCode(qrCodeUrl);
        setQrCodeUrl(qrCode);
        console.log("✅ QR Code generated successfully");
      }
    } catch (err) {
      console.error("Error verifying oath:", err);
      setError("Certificate not found");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!certificateRef.current) return;

    setIsDownloading(true);
    try {
      toast.info("Preparing certificate download...");
      const dataUrl = await toPng(certificateRef.current, {
        quality: 1.0,
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });
      
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `oath-certificate-${oathId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success("Certificate downloaded!");
    } catch (error) {
      console.error("Error downloading certificate:", error);
      toast.error("Failed to download certificate");
    } finally {
      setIsDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen gradient-nature flex items-center justify-center p-6">
        <IdleTimerDisplay showHomeButton={true} />
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xl text-primary font-semibold">
            Verifying certificate...
          </p>
        </div>
      </div>
    );
  }

  if (error || !certificateData) {
    return (
      <div className="min-h-screen gradient-nature flex items-center justify-center p-6">
        <IdleTimerDisplay showHomeButton={true} />
        <div className="max-w-md w-full bg-card rounded-3xl shadow-medium p-8 text-center space-y-6">
          <XCircle className="w-20 h-20 text-destructive mx-auto" />
          <h1 className="text-3xl font-bold text-foreground">
            Certificate Not Found
          </h1>
          <p className="text-muted-foreground">
            The certificate with ID <span className="font-mono">{oathId}</span> could not be verified.
          </p>
          <Button
            onClick={() => window.location.href = "/"}
            className="btn-touch bg-gradient-forest text-white"
          >
            Go to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-nature py-6 px-4 animate-fade-in">
      <IdleTimerDisplay showHomeButton={true} />
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Verification Success - Smaller header */}
        <div className="text-center">
          <CheckCircle className="w-16 h-16 text-accent mx-auto mb-2" />
          <h1 className="text-2xl md:text-3xl font-bold text-primary">
            Certificate Verified
          </h1>
          <p className="text-lg text-muted-foreground mt-1">
            This oath certificate is authentic
          </p>
        </div>

        {/* Actual Certificate from Cloud - Display the real certificate PDF from storage */}
        {certificateData.certificateUrl && !certificateImageError ? (
          <div className="bg-card rounded-2xl shadow-xl overflow-hidden w-full mx-auto p-2">
            <div className="relative w-full bg-white rounded-xl overflow-hidden" style={{ aspectRatio: "3/4", maxWidth: "600px", margin: "0 auto", minHeight: "600px" }}>
              {/* Display PDF using iframe - works best across all devices */}
              <iframe
                src={`${certificateData.certificateUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                className="w-full h-full rounded-xl border-0"
                title={`Certificate for ${certificateData.name}`}
                style={{ minHeight: "600px" }}
                onError={() => {
                  console.error("Failed to load certificate PDF, falling back to reconstructed view");
                  setCertificateImageError(true);
                }}
              />
              {/* Overlay with download option on hover */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/20 transition-colors rounded-xl pointer-events-none">
                <div className="opacity-0 hover:opacity-100 pointer-events-auto">
                  <Button
                    onClick={() => window.open(certificateData.certificateUrl!, '_blank')}
                    className="btn-touch bg-primary text-primary-foreground"
                  >
                    <Download className="w-5 h-5 mr-2" />
                    Open in New Tab
                  </Button>
                </div>
              </div>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-2">
              This is your actual certificate from the cloud
            </p>
          </div>
        ) : (
          /* Fallback: Reconstruct certificate if URL not available */
          <div 
            ref={certificateRef}
            className="relative bg-white rounded-2xl shadow-xl overflow-hidden w-full mx-auto"
            style={{
              backgroundImage: `url('${window.location.origin}/images/certificate_bg.png')`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              aspectRatio: "3/4",
              width: "100%",
              maxWidth: "600px",
              minHeight: "400px",
            }}
          >
            {/* Photo - Positioned at 38% from top */}
            {certificateData.photoUrl && (
              <div 
                className="absolute left-0 right-0 flex justify-center items-center"
                style={{ top: '38%' }}
              >
                <img
                  src={certificateData.photoUrl}
                  alt={certificateData.name}
                  className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-4 border-primary/30 shadow-lg"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    console.error("Photo failed to load:", certificateData.photoUrl);
                  }}
                />
              </div>
            )}

            {/* Name - Centered at 55% from top */}
            <div 
              className="absolute left-0 right-0 flex justify-center items-center"
              style={{ top: '55%' }}
            >
              <p className="text-2xl md:text-3xl font-bold text-gray-900 text-center px-8">
                {certificateData.name}
              </p>
            </div>

            {/* Pledge Text - Below the name at 63% */}
            <div 
              className="absolute left-0 right-0 flex justify-center items-center px-6"
              style={{ top: '63%' }}
            >
              <p className="text-sm md:text-base text-gray-800 text-center leading-relaxed max-w-sm">
                "{certificateData.oathText}"
              </p>
            </div>
          </div>
        )}

        {/* QR Code Section */}
        {qrCodeUrl && (
          <div className="bg-card rounded-2xl p-6 text-center space-y-4 shadow-lg">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Download className="w-6 h-6 text-primary" />
              <h3 className="text-lg font-semibold text-foreground">
                Scan to Download Certificate
              </h3>
            </div>
            <div className="flex justify-center">
              <img 
                src={qrCodeUrl} 
                alt="Scan to download certificate" 
                className="w-48 h-48 border-4 border-primary/20 shadow-lg rounded-xl"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Use your phone camera to scan this QR code
            </p>
          </div>
        )}

        {/* Download Buttons */}
        <div className="space-y-3">
          {certificateData.certificateUrl && (
            <Button
              onClick={() => window.open(certificateData.certificateUrl!, '_blank')}
              className="btn-touch w-full bg-gradient-forest text-white"
            >
              <Download className="w-5 h-5 mr-2" />
              Download PDF Certificate
            </Button>
          )}
          
          <Button
            onClick={handleDownloadCertificate}
            disabled={isDownloading}
            variant={certificateData.certificateUrl ? "outline" : "default"}
            className="btn-touch w-full"
          >
            <Download className="w-5 h-5 mr-2" />
            {isDownloading ? "Downloading..." : "Download as Image (PNG)"}
          </Button>
        </div>

        <Button
          onClick={() => window.location.href = "/"}
          variant="outline"
          className="btn-touch w-full"
        >
          Take Your Own Oath
        </Button>
      </div>
    </div>
  );
};

export default Verify;
