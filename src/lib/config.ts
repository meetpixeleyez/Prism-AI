export const LIMITS = {
  maxFiles: 5,
  maxImageBytes: 5 * 1024 * 1024,
  maxDocBytes: 10 * 1024 * 1024,
  maxDocChars: 40_000,
  maxMessages: 60,
  maxMessageChars: 20_000,
  maxTotalChars: 300_000,
  maxImagesPerRequest: 8,
  maxBodyBytes: 30 * 1024 * 1024,
  chatPerMinute: 20,
  extractPerMinute: 15,
};

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const DOC_EXTENSIONS = ["pdf", "docx", "txt", "md", "markdown", "csv"];
export const ACCEPT =
  ".png,.jpg,.jpeg,.webp,.pdf,.docx,.txt,.md,.markdown,.csv,image/png,image/jpeg,image/webp";
