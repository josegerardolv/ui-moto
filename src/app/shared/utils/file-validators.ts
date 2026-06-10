/**
 * Checks if the file type is valid based on the accept attribute.
 * @param file The file to check.
 * @param accept A comma-separated string of allowed file types (e.g., '.pdf,.jpg,image/*').
 * @returns True if the file type is valid, false otherwise.
 */
export function isFileTypeOk(file: File, accept: string): boolean {
  if (!accept) {
    return true; // No restriction
  }

  const allowedTypes = accept.split(',').map(type => type.trim().toLowerCase());
  const fileType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();

  return allowedTypes.some(type => {
    if (type.startsWith('.')) {
      // It's a file extension
      return fileName.endsWith(type);
    }
    if (type.endsWith('/*')) {
      // It's a wildcard MIME type (e.g., 'image/*')
      return fileType.startsWith(type.slice(0, -1));
    }
    // It's a specific MIME type
    return fileType === type;
  });
}

/**
 * Checks if the file size is within the specified limit.
 * @param file The file to check.
 * @param maxSizeMB The maximum allowed file size in megabytes.
 * @returns True if the file size is OK, false otherwise.
 */
export function isFileSizeOk(file: File, maxSizeMB: number): boolean {
  if (!maxSizeMB) {
    return true; // No size limit
  }
  const maxSizeInBytes = maxSizeMB * 1024 * 1024;
  return file.size <= maxSizeInBytes;
}

/**
 * Formats a file size in bytes to a human-readable string.
 * @param bytes The file size in bytes.
 * @returns A formatted string (e.g., '1.5 MB').
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1))} ${sizes[i]}`;
}