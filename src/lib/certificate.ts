import { supabase } from "@/integrations/supabase/client";
import QRCode from "qrcode";

export interface GenerateCertificateData {
  name: string;
  email?: string;
  oathText: string;
  language: string;
  photo: string;
}

export interface CertificateResponse {
  success: boolean;
  oathId: string;
  verificationUrl: string;
  photoUrl: string;
  pdfUrl?: string;
}

export const generateCertificate = async (
  data: GenerateCertificateData
): Promise<CertificateResponse> => {
  const { data: response, error } = await supabase.functions.invoke(
    "generate-certificate",
    {
      body: data,
    }
  );

  if (error) {
    console.error("Error generating certificate:", error);
    throw new Error(error.message || "Failed to generate certificate");
  }

  return response;
};

export const verifyCertificate = async (oathId: string) => {
  const { data: response, error } = await supabase.functions.invoke(
    "verify-certificate",
    {
      body: { oathId },
    }
  );

  if (error) {
    console.error("Error verifying certificate:", error);
    throw new Error(error.message || "Failed to verify certificate");
  }

  return response;
};

export const generateQRCode = async (url: string): Promise<string> => {
  try {
    const qrDataUrl = await QRCode.toDataURL(url, {
      width: 400,
      margin: 2,
      color: {
        dark: "#1a5f3a", // Forest green
        light: "#ffffff",
      },
    });
    return qrDataUrl;
  } catch (error) {
    console.error("Error generating QR code:", error);
    throw error;
  }
};

export const downloadImage = (dataUrl: string, filename: string) => {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
