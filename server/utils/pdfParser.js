// ============================================================
// utils/pdfParser.js — Extract text content from a PDF file
// ============================================================
import fs from 'fs/promises';
import pdfParse from 'pdf-parse';

/**
 * Reads a PDF file from disk and extracts its text content.
 *
 * @param {string} filePath - Absolute or relative path to the PDF file
 * @returns {Promise<string>} Cleaned plain-text content of the PDF
 */
export async function parsePDF(filePath) {
  try {
    // Read the file into a buffer (pdf-parse requires a Buffer)
    const fileBuffer = await fs.readFile(filePath);

    // Parse the PDF buffer to extract text
    const pdfData = await pdfParse(fileBuffer);

    // Clean up the extracted text:
    //  - Collapse multiple whitespace characters (spaces, tabs) into a single space
    //  - Collapse multiple consecutive newlines into a single newline
    //  - Trim leading/trailing whitespace
    const cleanedText = pdfData.text
      .replace(/[ \t]+/g, ' ')       // collapse horizontal whitespace
      .replace(/\n{3,}/g, '\n\n')    // collapse excessive newlines
      .trim();

    return cleanedText;
  } catch (error) {
    console.error('❌ PDF parsing error:', error.message);
    throw new Error(`Failed to parse PDF file: ${error.message}`);
  }
}
