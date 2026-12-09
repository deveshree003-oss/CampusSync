import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
} from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { createWorker, PSM } from "tesseract.js";
import { preprocessCanvas, type NormalizedRegion } from "./timetableImage";

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface OcrProgress {
  progress: number;
  status: string;
}

export interface OcrWord {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  page: number;
}

export interface TimetableOcrResult {
  rawText: string;
  words: OcrWord[];
  width: number;
  height: number;
}

const isPdfFile = (file: File) =>
  file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

const isImageFile = (file: File) =>
  file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name);

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Unknown OCR error.";
}

async function loadImage(file: File) {
  const url = URL.createObjectURL(file);
  const image = new window.Image();
  image.src = url;

  try {
    await image.decode();
    return image;
  } catch {
    URL.revokeObjectURL(url);
    throw new Error("The image could not be opened. Try another PNG or JPEG file.");
  }
}

async function renderPdfPage(document: PDFDocumentProxy, pageNumber: number) {
  const page = await document.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({
    scale: Math.min(2, 2200 / baseViewport.width),
  });
  const canvas = window.document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("This browser could not create a canvas for PDF rendering.");
  }

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, canvasContext: context, viewport }).promise;
  page.cleanup();

  return canvas;
}

async function renderImageFile(file: File) {
  const image = await loadImage(file);
  const url = image.src;

  try {
    const canvas = window.document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("This browser could not read the selected image.");
    }

    context.drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function scanTimetable(
  file: File,
  onProgress: (progress: OcrProgress) => void = () => undefined,
  region?: NormalizedRegion,
): Promise<TimetableOcrResult> {
  if (!file) {
    throw new Error("Choose a timetable file before scanning.");
  }

  const isPdf = isPdfFile(file);
  if (!isPdf && !isImageFile(file)) {
    throw new Error("Choose a PNG, JPG, JPEG, or PDF file to scan.");
  }

  let pdfDocument: PDFDocumentProxy | null = null;
  let pdfLoadingTask: PDFDocumentLoadingTask | null = null;
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  let currentPage = 1;
  let pageCount = 1;

  try {
    onProgress({ progress: 0, status: isPdf ? "Opening PDF" : "Preparing image" });

    if (isPdf) {
      const data = new Uint8Array(await file.arrayBuffer());
      pdfLoadingTask = getDocument({ data });
      pdfDocument = await pdfLoadingTask.promise;
      pageCount = pdfDocument.numPages;

      if (pageCount < 1) {
        throw new Error("The PDF does not contain any pages.");
      }
    }

    worker = await createWorker("eng", 1, {
      logger: ({ status, progress }) => {
        const fraction = Math.max(0, Math.min(1, progress ?? 0));
        const overallProgress = isPdf
          ? 8 + (((currentPage - 1 + fraction) / pageCount) * 90)
          : fraction * 98;

        onProgress({
          progress: Math.round(overallProgress),
          status: isPdf ? `Page ${currentPage} of ${pageCount}: ${status}` : status,
        });
      },
    });
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });

    const extractedPages: string[] = [];
    const words: OcrWord[] = [];
    let resultWidth = 0;
    let resultHeight = 0;

    const pageIterator = pdfDocument
      ? Array.from({ length: pageCount }, (_, index) => index + 1)
      : [1];

    for (currentPage of pageIterator) {
      let sourceCanvas: HTMLCanvasElement;
      if (pdfDocument) {
        onProgress({
          progress: Math.round(5 + ((currentPage - 1) / pageCount) * 5),
          status: `Rendering PDF page ${currentPage} of ${pageCount}`,
        });
        sourceCanvas = await renderPdfPage(pdfDocument, currentPage);
      } else {
        sourceCanvas = await renderImageFile(file);
      }

      const processedCanvas = preprocessCanvas(sourceCanvas, region);
      sourceCanvas.width = 0;
      sourceCanvas.height = 0;

      try {
        const result = await worker.recognize(processedCanvas, {}, { blocks: true });
        const pageText = result.data.text.trim();
        if (pageText) {
          extractedPages.push(pdfDocument ? `Page ${currentPage}\n${pageText}` : pageText);
        }

        resultWidth = processedCanvas.width;
        resultHeight = processedCanvas.height;
        const recognizedWords = (result.data.blocks ?? []).flatMap((block) =>
          block.paragraphs.flatMap((paragraph) =>
            paragraph.lines.flatMap((line) => line.words),
          ),
        );
        for (const word of recognizedWords) {
          if (word.text.trim()) {
            words.push({
              text: word.text.trim(),
              confidence: word.confidence,
              bbox: word.bbox,
              page: currentPage,
            });
          }
        }
      } finally {
        processedCanvas.width = 0;
        processedCanvas.height = 0;
      }
    }

    const rawText = extractedPages.filter(Boolean).join("\n\n").trim();
    if (!rawText) {
      throw new Error(
        "No readable text was found. Try a sharper, well-lit image with the full timetable visible.",
      );
    }

    onProgress({ progress: 100, status: "Text extraction complete" });
    return { rawText, words, width: resultWidth, height: resultHeight };
  } catch (error) {
    const message = errorText(error);
    if (message.startsWith("No readable text was found.")) {
      throw error;
    }
    throw new Error(`OCR processing failed: ${message}`);
  } finally {
    if (worker) await worker.terminate().catch(() => undefined);
    if (pdfLoadingTask) await pdfLoadingTask.destroy().catch(() => undefined);
  }
}
