export interface ProcessedImage {
  data: string; // Base64 string
  mimeType: string;
}

export interface GenerationState {
  original: ProcessedImage | null;
  modified: string | null; // Base64 string of the result
  isLoading: boolean;
  error: string | null;
}
