// ============================================================
// utils/pdfParser.js — Extract text content from PDF and DOCX files
// ============================================================
import fs from 'fs/promises';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

/**
 * Normalizes extracted plain text from a resume document.
 *
 * @param {string} rawText - Raw extracted text
 * @returns {string} Cleaned plain-text content
 */
function cleanExtractedText(rawText = '') {
  return String(rawText)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Reads a PDF file from disk and extracts its text content.
 *
 * @param {string} filePath - Absolute or relative path to the PDF file
 * @returns {Promise<string>} Cleaned plain-text content of the PDF
 */
export async function parsePDF(filePath) {
  try {
    const fileBuffer = await fs.readFile(filePath);
    const pdfData = await pdfParse(fileBuffer);
    return cleanExtractedText(pdfData.text);
  } catch (error) {
    console.error('❌ PDF parsing error:', error.message);
    throw new Error(`Failed to parse PDF file: ${error.message}`);
  }
}

/**
 * Reads a DOCX file from disk and extracts its text content.
 *
 * @param {string} filePath - Absolute or relative path to the DOCX file
 * @returns {Promise<string>} Cleaned plain-text content of the DOCX
 */
export async function parseDOCX(filePath) {
  try {
    const result = await mammoth.extractRawText({ path: filePath });
    return cleanExtractedText(result.value);
  } catch (error) {
    console.error('❌ DOCX parsing error:', error.message);
    throw new Error(`Failed to parse DOCX file: ${error.message}`);
  }
}

/**
 * Extracts text content from either a PDF or DOCX resume file.
 *
 * @param {string} filePath - Path to the uploaded file
 * @param {string} [originalName] - Original file name (used to detect extension)
 * @returns {Promise<string>} Cleaned plain-text content
 */
export async function parseResumeFile(filePath, originalName = '') {
  const ext = path.extname(originalName || filePath).toLowerCase();
  if (ext === '.docx') {
    return parseDOCX(filePath);
  }
  if (ext === '.pdf' || !ext) {
    return parsePDF(filePath);
  }
  throw new Error('Unsupported file format. Only PDF and DOCX files are allowed.');
}
