import axios from "axios";
import { Platform } from "react-native";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Upload a document (PDF or TXT) to the Cortex backend for indexing.
 * Handles both web and mobile platforms.
 */
export const uploadDocument = async (file: any) => {
  const formData = new FormData();

  if (Platform.OS === "web") {
    // On web, fetch the blob from the URI and create a proper File object
    const response = await fetch(file.uri);
    const blob = await response.blob();
    const fileObj = new File([blob], file.name, {
      type: file.mimeType || "application/pdf",
    });
    formData.append("file", fileObj);
  } else {
    // On mobile, use the URI-based approach
    // @ts-ignore
    formData.append("file", {
      uri: file.uri,
      name: file.name,
      type: file.mimeType || "application/pdf",
    });
  }

  const res = await axios.post(`${BASE_URL}/api/upload`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return res.data;
};

/**
 * Send a question to the Cortex RAG pipeline and receive a grounded answer.
 */
export const askQuestion = async (
  question: string,
  collectionName: string
) => {
  const response = await api.post("/api/chat/ask", {
    question,
    collectionName,
  });
  return response.data;
};

export default api;
