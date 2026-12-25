import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useOath } from "@/contexts/OathContext";
import { Camera as CameraIcon } from "lucide-react";
import { toast } from "sonner";
import { useIdleTimer } from "@/hooks/use-idle-timer";
import { IdleTimerDisplay } from "@/components/IdleTimerDisplay";

const Camera = () => {
  const navigate = useNavigate();
  const { userData, setPhoto } = useOath();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showGetReady, setShowGetReady] = useState(false);

  const { secondsLeft } = useIdleTimer(60); // 60 seconds idle timeout

  useEffect(() => {
    if (!userData) {
      navigate("/form");
      return;
    }

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    // Auto-start countdown immediately when camera loads
    if (stream && !isCapturing) {
      autoStartCountdown();
    }
  }, [stream]);

  const autoStartCountdown = () => {
    if (isCapturing) return;
    
    setShowGetReady(true);
    setIsCapturing(true);
    
    // Show "Get Ready" for 2 seconds
    setTimeout(() => {
      setShowGetReady(false);
      setCountdown(5);
      
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            capturePhoto();
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    }, 2000);
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 1280, height: 720 },
        audio: false,
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
      toast.error("Unable to access camera");
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const imageData = canvas.toDataURL("image/jpeg", 0.9);
      
      // Stop camera stream
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      
      // Set photo and immediately navigate
      setPhoto(imageData);
      navigate("/oath-selection");
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4">
      <IdleTimerDisplay secondsLeft={secondsLeft} />
      <div className="w-full max-w-4xl">
        {/* Camera Preview - Full Screen */}
        <div className="relative w-full aspect-[4/3] bg-gray-900 rounded-3xl overflow-hidden mb-6">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          
          {/* Get Ready Alert */}
          {showGetReady && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-6 animate-scale-in">
              <CameraIcon className="w-24 h-24 text-white animate-karaoke-pulse" />
              <div className="text-white text-4xl font-bold text-center px-8">
                Get Ready!
                <br />
                <span className="text-2xl">Please look into the camera</span>
              </div>
            </div>
          )}
          
          {/* Countdown Overlay */}
          {countdown !== null && !showGetReady && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
              <div className="text-white text-9xl font-bold animate-karaoke-pulse">
                {countdown}
              </div>
            </div>
          )}
          
          {/* Frame Guide */}
          <div className="absolute inset-0 border-4 border-white/30 rounded-3xl m-8" />
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
};

export default Camera;
