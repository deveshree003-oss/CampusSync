import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  Image,
  Plus,
  RotateCcw,
  ScanLine,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  scanTimetable,
  scanTimetableWithGemini,
  TimetableScanError,
  MAX_GEMINI_UPLOAD_BYTES,
  type OcrTiming,
} from "../services/timetableOcr";
import {
  parseGeminiTimetable,
  parseTimetableGrid,
  supportedWeekdays,
  weekdays,
  type ReviewableTimetableRow,
  type StructuredTimetable,
  type Weekday,
} from "../services/timetableParser";
import type { NormalizedRegion } from "../services/timetableImage";
import { useAcademic } from "../hooks/useAcademic";
import { timetableFromRows } from "../context/academicReducer";
import type { Timetable } from "../types/academic";
import { classGaps, formatDuration } from "../selectors/academic";
import { createScanRequestGuard } from "../services/scanRequestGuard";

const supportedExtensions = new Set(["png", "jpg", "jpeg", "pdf"]);
const supportedMimeTypes = new Set([
  "image/png",
  "image/jpeg",
  "application/pdf",
]);

const initialTimetable: ReviewableTimetableRow[] = [
  {
    time: "09:00 - 10:00",
    Monday: "Data Structures",
    Tuesday: "Mathematics",
    Wednesday: "Data Structures",
    Thursday: "Physics",
    Friday: "Mathematics",
    Saturday: "",
  },
  {
    time: "10:00 - 11:00",
    Monday: "Database Systems",
    Tuesday: "",
    Wednesday: "Database Systems",
    Thursday: "",
    Friday: "Programming Lab",
    Saturday: "Workshop",
  },
  {
    time: "11:15 - 12:15",
    Monday: "",
    Tuesday: "Computer Networks",
    Wednesday: "",
    Thursday: "Computer Networks",
    Friday: "Programming Lab",
    Saturday: "",
  },
  {
    time: "13:00 - 14:00",
    Monday: "Operating Systems",
    Tuesday: "",
    Wednesday: "Operating Systems",
    Thursday: "",
    Friday: "",
    Saturday: "",
  },
  {
    time: "14:00 - 15:00",
    Monday: "",
    Tuesday: "Project Work",
    Wednesday: "",
    Thursday: "Project Work",
    Friday: "Seminar",
    Saturday: "",
  },
];

interface ScanPerformance {
  requestId: number;
  startedAt: number;
  imagePreparationMs?: number;
  browserFetchMs?: number;
  responseJsonMs?: number;
  browserRequestMs?: number;
  browserStatus?: number;
  inputBytes?: number;
  outputBytes?: number;
  imageWidth?: number;
  imageHeight?: number;
  cropped?: boolean;
  browserOcrMs?: number;
  frontendParseMs?: number;
  renderStartedAt?: number;
  pendingResult?: StructuredTimetable;
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function createEmptyTimetableRow(): ReviewableTimetableRow {
  return {
    time: "",
    Monday: "",
    Tuesday: "",
    Wednesday: "",
    Thursday: "",
    Friday: "",
    Saturday: "",
  };
}

function rowsFromTimetable(timetable: Timetable): ReviewableTimetableRow[] {
  if (timetable.reviewGrid) {
    return timetable.reviewGrid.rows.map((row) => ({
      ...row,
      confidence: row.confidence ? { ...row.confidence } : undefined,
      needsReview: row.needsReview ? { ...row.needsReview } : undefined,
      source: row.source ? { ...row.source } : undefined,
      kind: row.kind ? { ...row.kind } : undefined,
      mergedGroup: row.mergedGroup ? { ...row.mergedGroup } : undefined,
    }));
  }

  const rows = new Map<string, ReviewableTimetableRow>();
  for (const entry of timetable.entries) {
    const time = `${entry.startTime} - ${entry.endTime}`;
    const row = rows.get(time) ?? { ...createEmptyTimetableRow(), time };
    row[entry.day] = entry.subject;
    row.source = { ...row.source, [entry.day]: timetable.source };
    row.kind = { ...row.kind, [entry.day]: "class" };
    rows.set(time, row);
  }
  return [...rows.values()].sort((a, b) => a.time.localeCompare(b.time));
}

function isImageFile(file: File) {
  return file.type.startsWith("image/") || /\.(png|jpe?g)$/i.test(file.name);
}

function isPdfFile(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function isSupportedFile(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const supportedExtension = extension && supportedExtensions.has(extension);
  const supportedMimeType = supportedMimeTypes.has(file.type);

  return Boolean(
    supportedExtension &&
      (!file.type || supportedMimeType || file.type === "application/octet-stream"),
  );
}

function SyncScan() {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const scanLockRef = useRef(false);
  const scanAbortRef = useRef<AbortController | null>(null);
  const scanPerformanceRef = useRef<ScanPerformance | null>(null);
  const [requestGuard] = useState(createScanRequestGuard);
  const academic = useAcademic();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isSelectingRegion, setIsSelectingRegion] = useState(false);
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null);
  const [cropRegion, setCropRegion] = useState<NormalizedRegion>({ x: 0, y: 0, width: 1, height: 1 });
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [periodCount, setPeriodCount] = useState(7);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRetryScan, setCanRetryScan] = useState(false);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [structuredTimetable, setStructuredTimetable] = useState<StructuredTimetable | null>(null);
  const [confirmed, setConfirmed] = useState(() => academic.timetable !== null);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("");
  const [allowBrowserFallback, setAllowBrowserFallback] = useState(false);
  const [scanEngine, setScanEngine] = useState<"gemini" | "tesseract" | null>(null);
  const [timetableSource, setTimetableSource] = useState<"demo" | "ocr" | "manual">(() => academic.timetable?.source ?? "demo");
  const [displayDays, setDisplayDays] = useState<Weekday[]>(
    () => academic.timetable?.reviewGrid?.days ?? [...weekdays],
  );
  const [timetable, setTimetable] = useState<ReviewableTimetableRow[]>(
    () => academic.timetable ? rowsFromTimetable(academic.timetable) : initialTimetable,
  );

  useEffect(() => () => {
    requestGuard.invalidate();
    scanAbortRef.current?.abort();
    scanAbortRef.current = null;
    scanLockRef.current = false;
  }, [requestGuard]);

  useLayoutEffect(() => {
    const timing = scanPerformanceRef.current;
    if (
      !timing ||
      timing.pendingResult !== structuredTimetable ||
      timing.renderStartedAt === undefined
    ) {
      return;
    }

    console.info("[SyncScan performance]", {
      outcome: "success",
      imagePreparationMs: timing.imagePreparationMs,
      browserFetchMs: timing.browserFetchMs,
      responseJsonMs: timing.responseJsonMs,
      browserRequestMs: timing.browserRequestMs,
      browserStatus: timing.browserStatus,
      inputBytes: timing.inputBytes,
      outputBytes: timing.outputBytes,
      imageWidth: timing.imageWidth,
      imageHeight: timing.imageHeight,
      cropped: timing.cropped,
      browserOcrMs: timing.browserOcrMs,
      frontendParseMs: timing.frontendParseMs,
      frontendRenderCommitMs: performance.now() - timing.renderStartedAt,
      totalEndToEndMs: performance.now() - timing.startedAt,
    });
    scanPerformanceRef.current = null;
  }, [structuredTimetable]);

  const invalidateScan = () => {
    requestGuard.invalidate();
    scanAbortRef.current?.abort();
    if (!scanLockRef.current) setIsScanning(false);
    setConfirmationError(null);
  };

  useEffect(() => () => { if (previewRef.current) URL.revokeObjectURL(previewRef.current); }, []);

  const updatePreview = (file: File | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = file ? URL.createObjectURL(file) : null;
    previewRef.current = url;
    setPreviewUrl(url);
  };

  const selectFile = (file?: File) => {
    if (!file) return;
    invalidateScan();

    setErrorMessage(null);
    setCanRetryScan(false);
    setSuccessMessage(null);
    setExtractedText(null);
    setStructuredTimetable(null);
    setConfirmed(false);
    setOcrProgress(0);
    setOcrStatus("");
    setScanEngine(null);
    setTimetable(initialTimetable.map((row) => ({ ...row })));
    setTimetableSource("demo");
    setCropRegion({ x: 0, y: 0, width: 1, height: 1 });
    setImageDimensions(null);
    setDisplayDays([...weekdays]);

    if (!isSupportedFile(file)) {
      updatePreview(null);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setErrorMessage("That file type is not supported. Choose a PNG, JPG, JPEG, or PDF.");
      return;
    }
    if (isImageFile(file) && file.size > MAX_GEMINI_UPLOAD_BYTES) {
      updatePreview(null);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setErrorMessage("This image exceeds the 10 MB limit. Choose a smaller PNG or JPEG image.");
      return;
    }

    updatePreview(file);
    setSelectedFile(file);
  };

  const removeFile = () => {
    invalidateScan();
    updatePreview(null);
    setSelectedFile(null);
    setErrorMessage(null);
    setCanRetryScan(false);
    setSuccessMessage(null);
    setExtractedText(null);
    setStructuredTimetable(null);
    setConfirmed(false);
    setOcrProgress(0);
    setOcrStatus("");
    setScanEngine(null);
    setTimetable(initialTimetable.map((row) => ({ ...row })));
    setTimetableSource("demo");
    setCropRegion({ x: 0, y: 0, width: 1, height: 1 });
    setImageDimensions(null);
    setDisplayDays([...weekdays]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleScan = async () => {
    if (!selectedFile || scanLockRef.current) return;
    scanLockRef.current = true;
    const controller = new AbortController();
    scanAbortRef.current = controller;
    const requestId = requestGuard.start();
    scanPerformanceRef.current = {
      requestId,
      startedAt: performance.now(),
      imageWidth: imageDimensions?.width,
      imageHeight: imageDimensions?.height,
    };

    setErrorMessage(null);
    setCanRetryScan(false);
    setSuccessMessage(null);
    setConfirmed(false);
    setIsScanning(true);
    setOcrProgress(0);
    setOcrStatus("Preparing OCR");

    try {
      const updateProgress = ({ progress, status }: { progress: number; status: string }) => {
        if (!requestGuard.isCurrent(requestId)) return;
        setOcrProgress(progress);
        setOcrStatus(status);
      };
      let parsedTimetable: StructuredTimetable;
      let engine: "gemini" | "tesseract";

      if (isImageFile(selectedFile)) {
        try {
          const result = await scanTimetableWithGemini(
            selectedFile,
            updateProgress,
            cropRegion,
            controller.signal,
            (timing: OcrTiming) => {
              const performanceData = scanPerformanceRef.current;
              if (!performanceData || performanceData.requestId !== requestId) return;
              if (timing.stage === "image_preparation") {
                performanceData.imagePreparationMs = timing.durationMs;
                performanceData.inputBytes = timing.inputBytes;
                performanceData.outputBytes = timing.outputBytes;
                performanceData.cropped = timing.cropped;
              } else if (timing.stage === "browser_fetch") {
                performanceData.browserFetchMs = timing.durationMs;
                performanceData.browserStatus = timing.status;
              } else if (timing.stage === "response_json") {
                performanceData.responseJsonMs = timing.durationMs;
              } else {
                performanceData.browserRequestMs = timing.durationMs;
              }
            },
          );
          if (!requestGuard.isCurrent(requestId)) return;
          const parseStarted = performance.now();
          parsedTimetable = parseGeminiTimetable(result);
          const performanceData = scanPerformanceRef.current;
          if (performanceData?.requestId === requestId) {
            performanceData.frontendParseMs = performance.now() - parseStarted;
          }
          engine = "gemini";
          setExtractedText([
            "Gemini structured extraction",
            ...result.periods.map((period) => `${period.label}: ${period.start_time ?? "UNKNOWN"} - ${period.end_time ?? "UNKNOWN"}`),
            ...result.entries.map((entry) => `${entry.kind}: ${entry.subject}`),
          ].join("\n"));
        } catch (geminiError) {
          if (
            !allowBrowserFallback ||
            (geminiError instanceof TimetableScanError &&
              (geminiError.code === "cancelled" || geminiError.code === "invalid_file"))
          ) {
            throw geminiError;
          }
          updateProgress({ progress: 5, status: "Gemini unavailable; using browser OCR fallback" });
          const browserOcrStarted = performance.now();
          const fallback = await scanTimetable(selectedFile, updateProgress, cropRegion);
          const performanceData = scanPerformanceRef.current;
          if (performanceData?.requestId === requestId) {
            performanceData.browserOcrMs = performance.now() - browserOcrStarted;
          }
          if (!requestGuard.isCurrent(requestId)) return;
          const parseStarted = performance.now();
          parsedTimetable = parseTimetableGrid(
            fallback.words,
            fallback.width,
            fallback.height,
            periodCount,
          );
          if (performanceData?.requestId === requestId) {
            performanceData.frontendParseMs = performance.now() - parseStarted;
          }
          engine = "tesseract";
          setExtractedText(fallback.rawText);
        }
      } else {
        const browserOcrStarted = performance.now();
        const result = await scanTimetable(selectedFile, updateProgress);
        const performanceData = scanPerformanceRef.current;
        if (performanceData?.requestId === requestId) {
          performanceData.browserOcrMs = performance.now() - browserOcrStarted;
        }
        const parseStarted = performance.now();
        parsedTimetable = parseTimetableGrid(
          result.words,
          result.width,
          result.height,
          periodCount,
        );
        if (performanceData?.requestId === requestId) {
          performanceData.frontendParseMs = performance.now() - parseStarted;
        }
        engine = "tesseract";
        setExtractedText(result.rawText);
      }

      if (!requestGuard.isCurrent(requestId)) return;
      const performanceData = scanPerformanceRef.current;
      if (performanceData?.requestId === requestId) {
        performanceData.pendingResult = parsedTimetable;
        performanceData.renderStartedAt = performance.now();
      }
      setStructuredTimetable(parsedTimetable);
      setScanEngine(engine);
      const recognizedEntries = parsedTimetable.entries.filter((entry) => entry.subject && entry.kind !== "unknown");
      if (recognizedEntries.length > 0) {
        setTimetable(parsedTimetable.rows);
        setTimetableSource("ocr");
        setDisplayDays(parsedTimetable.days);
        setSuccessMessage(
          `${engine === "gemini" ? "Gemini" : "Browser OCR"} extracted ${recognizedEntries.length} timetable cells from ${selectedFile.name}; ${parsedTimetable.entries.filter((entry) => entry.needsReview).length} need review.`,
        );
      } else {
        setTimetable([]);
        setTimetableSource("manual");
        setSuccessMessage(
          `Text was extracted from ${selectedFile.name}, but no timetable cells could be confidently located. Use the extraction details and add rows manually.`,
        );
      }
    } catch (error) {
      if (!requestGuard.isCurrent(requestId)) return;
      const performanceData = scanPerformanceRef.current;
      if (performanceData?.requestId === requestId) {
        console.info("[SyncScan performance]", {
          outcome: "failed",
          errorCode: error instanceof TimetableScanError ? error.code : "processing_error",
          httpStatus: error instanceof TimetableScanError ? error.status : null,
          imagePreparationMs: performanceData.imagePreparationMs,
          browserFetchMs: performanceData.browserFetchMs,
          responseJsonMs: performanceData.responseJsonMs,
          browserRequestMs: performanceData.browserRequestMs,
          browserStatus: performanceData.browserStatus,
          inputBytes: performanceData.inputBytes,
          outputBytes: performanceData.outputBytes,
          imageWidth: performanceData.imageWidth,
          imageHeight: performanceData.imageHeight,
          cropped: performanceData.cropped,
          browserOcrMs: performanceData.browserOcrMs,
          frontendParseMs: performanceData.frontendParseMs,
          totalEndToEndMs: performance.now() - performanceData.startedAt,
        });
        scanPerformanceRef.current = null;
      }
      setErrorMessage(
        error instanceof Error ? error.message : "The timetable could not be scanned.",
      );
      setCanRetryScan(
        !(error instanceof TimetableScanError) ||
        (error.code !== "invalid_file" && error.code !== "cancelled"),
      );
    } finally {
      if (scanAbortRef.current === controller) {
        scanAbortRef.current = null;
        scanLockRef.current = false;
        setIsScanning(false);
      }
    }
  };

  const updateEntry = (rowIndex: number, day: Weekday, value: string) => {
    invalidateScan();
    setTimetableSource((current) => current === "demo" ? "manual" : current);
    setConfirmed(false);
    setTimetable((current) =>
      current.map((row, index) =>
        index === rowIndex
          ? {
              ...row,
              [day]: value,
              needsReview: { ...row.needsReview, [day]: !value.trim() },
              source: { ...row.source, [day]: "manual" },
               kind: { ...row.kind, [day]: "manual" },
               mergedGroup: { ...row.mergedGroup, [day]: undefined },
            }
          : row,
      ),
    );
  };

  const updateTime = (rowIndex: number, value: string) => {
    invalidateScan();
    setTimetableSource((current) => current === "demo" ? "manual" : current);
    setConfirmed(false);
    setTimetable((current) =>
      current.map((row, index) =>
        index === rowIndex ? { ...row, time: value } : row,
      ),
    );
  };

  const addTimeSlot = () => {
    invalidateScan();
    setConfirmed(false);
    setTimetable((current) => [...current, createEmptyTimetableRow()]);
    setTimetableSource((current) => (current === "demo" ? "manual" : current));
  };

  const startBlankTimetable = () => {
    invalidateScan();
    setConfirmed(false);
    setTimetable([createEmptyTimetableRow()]);
    setDisplayDays([...weekdays]);
    setTimetableSource("manual");
    setStructuredTimetable(null);
  };

  const changeDay = (dayIndex: number, nextDay: Weekday) => {
    const currentDay = displayDays[dayIndex];
    if (currentDay === nextDay) return;
    invalidateScan();
    setTimetableSource((current) => current === "demo" ? "manual" : current);
    const otherIndex = displayDays.indexOf(nextDay);

    setTimetable((current) =>
      current.map((row) => {
        const updated = { ...row, confidence: { ...row.confidence }, needsReview: { ...row.needsReview }, source: { ...row.source }, kind: { ...row.kind }, mergedGroup: { ...row.mergedGroup } };
        [updated[currentDay], updated[nextDay]] = [updated[nextDay], updated[currentDay]];
        [updated.confidence![currentDay], updated.confidence![nextDay]] = [
          updated.confidence?.[nextDay],
          updated.confidence?.[currentDay],
        ];
        [updated.needsReview![currentDay], updated.needsReview![nextDay]] = [
          updated.needsReview?.[nextDay],
          updated.needsReview?.[currentDay],
        ];
        [updated.source![currentDay], updated.source![nextDay]] = [
          updated.source?.[nextDay],
          updated.source?.[currentDay],
        ];
        [updated.kind![currentDay], updated.kind![nextDay]] = [
          updated.kind?.[nextDay],
          updated.kind?.[currentDay],
        ];
        [updated.mergedGroup![currentDay], updated.mergedGroup![nextDay]] = [
          updated.mergedGroup?.[nextDay],
          updated.mergedGroup?.[currentDay],
        ];
        return updated;
      }),
    );
    setDisplayDays((current) => {
      const updated = [...current];
      updated[dayIndex] = nextDay;
      if (otherIndex >= 0) updated[otherIndex] = currentDay;
      return updated;
    });
    setConfirmed(false);
  };

  const selectionPoint = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height)),
    };
  };

  const startRegionSelection = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isSelectingRegion) return;
    invalidateScan();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = selectionPoint(event);
    setSelectionStart(point);
    setCropRegion({ x: point.x, y: point.y, width: 0, height: 0 });
  };

  const moveRegionSelection = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isSelectingRegion || !selectionStart) return;
    const point = selectionPoint(event);
    setCropRegion({
      x: Math.min(selectionStart.x, point.x),
      y: Math.min(selectionStart.y, point.y),
      width: Math.abs(point.x - selectionStart.x),
      height: Math.abs(point.y - selectionStart.y),
    });
  };

  const endRegionSelection = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isSelectingRegion || !selectionStart) return;
    moveRegionSelection(event);
    setIsSelectingRegion(false);
    setSelectionStart(null);
  };

  const confirmTimetable = () => {
    invalidateScan();
    if (timetableSource === "demo") {
      setConfirmationError("Edit the example or add your timetable before confirming.");
      return;
    }
    const result = timetableFromRows(timetable, displayDays);
    if (result.error) {
      setConfirmationError(result.error);
      setConfirmed(false);
      return;
    }
    academic.confirmTimetable(result.entries, timetableSource, {
      days: [...displayDays],
      rows: timetable,
    });
    setConfirmationError(null);
    setConfirmed(true);
  };

  const gaps = classGaps(academic.timetable);
  const longestGap = gaps.reduce((longest, gap) => Math.max(longest, gap.durationMinutes), 0);
  const insights = academic.timetable ? [
    { title: "Total classes", value: String(academic.timetable.entries.length), description: "Across your confirmed week", icon: BookOpen, color: "bg-orange-100 text-orange-600" },
    { title: "Free time slots", value: String(gaps.length), description: "Gaps between confirmed classes", icon: CalendarDays, color: "bg-emerald-100 text-emerald-700" },
    { title: "Longest available break", value: longestGap ? formatDuration(longestGap) : "—", description: "Between confirmed classes only", icon: Clock3, color: "bg-sky-100 text-sky-700" },
  ] : [];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Sparkles size={14} />
            Smart Timetable Scanner
          </div>
          <h1 className="text-3xl font-bold text-slate-900">SyncScan</h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Turn your college timetable into a smarter daily schedule.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <ScanLine size={17} className="text-orange-500" />
          Plan around your class day
        </div>
      </header>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Upload Your Timetable
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Add a clear image or PDF to get started. Images are sent to the configured timetable service; PDFs stay in your browser.
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
            className="sr-only"
            onChange={(event) => selectFile(event.target.files?.[0])}
            aria-label="Choose timetable file"
          />

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setIsDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              selectFile(event.dataTransfer.files[0]);
            }}
            className={`rounded-xl border-2 border-dashed p-5 transition sm:p-7 ${
              isDragging
                ? "border-orange-400 bg-orange-50"
                : "border-slate-300 bg-slate-50/70"
            }`}
          >
            {selectedFile ? (
              <div className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="rounded-lg bg-orange-100 p-2.5 text-orange-600">
                      {isImageFile(selectedFile) ? (
                        <Image size={20} />
                      ) : (
                        <FileText size={20} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatFileSize(selectedFile.size)} · Ready to scan
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="inline-flex items-center gap-1 self-start rounded-md px-2 py-1.5 text-sm font-medium text-slate-500 hover:bg-white hover:text-rose-600 sm:self-auto"
                  >
                    <X size={16} />
                    Remove file
                  </button>
                </div>

                {previewUrl && isImageFile(selectedFile) && (
                  <div className="space-y-3">
                    <div
                      onPointerDown={startRegionSelection}
                      onPointerMove={moveRegionSelection}
                      onPointerUp={endRegionSelection}
                      className={`relative w-full touch-none overflow-hidden rounded-lg border border-slate-200 bg-white ${
                        isSelectingRegion ? "cursor-crosshair" : ""
                      }`}
                      style={imageDimensions
                        ? { aspectRatio: `${imageDimensions.width} / ${imageDimensions.height}` }
                        : undefined}
                    >
                      <img
                        src={previewUrl}
                        alt={`Original preview of ${selectedFile.name}`}
                        draggable={false}
                        onLoad={(event) =>
                          setImageDimensions({
                            width: event.currentTarget.naturalWidth,
                            height: event.currentTarget.naturalHeight,
                          })
                        }
                        className="absolute inset-0 h-full w-full select-none object-contain"
                      />
                      <div
                        className="pointer-events-none absolute border-2 border-orange-500 bg-orange-400/10 shadow-[0_0_0_9999px_rgba(15,23,42,0.22)]"
                        style={{
                          left: `${cropRegion.x * 100}%`,
                          top: `${cropRegion.y * 100}%`,
                          width: `${cropRegion.width * 100}%`,
                          height: `${cropRegion.height * 100}%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-500">
                        {isSelectingRegion
                          ? "Drag around the timetable grid, including its day and period headers."
                          : "Select just the weekly grid to keep page headings and reference tables out of OCR."}
                      </p>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => setIsSelectingRegion(true)}
                          className="rounded-md px-2 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-50"
                        >
                          Select grid area
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            invalidateScan();
                            setCropRegion({ x: 0, y: 0, width: 1, height: 1 });
                            setIsSelectingRegion(false);
                          }}
                          className="rounded-md px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          Full image
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {previewUrl && isPdfFile(selectedFile) && (
                  <iframe
                    src={previewUrl}
                    title={`Preview of ${selectedFile.name}`}
                    className="h-64 w-full rounded-lg border border-slate-200 bg-white"
                  />
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 rounded-xl bg-orange-100 p-3 text-orange-600">
                  <Upload size={24} />
                </div>
                <h3 className="text-base font-semibold text-slate-800">
                  Drop your timetable here
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Drag and drop your timetable here or browse files.
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  PNG, JPG, JPEG, or PDF
                </p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50"
                >
                  <FileText size={17} />
                  Browse Files
                </button>
                <p className="mt-4 max-w-md text-xs leading-5 text-slate-500">
                  {academic.timetable ? "Your confirmed timetable remains available in SyncFocus until you confirm a new draft." : "No timetable uploaded yet. Choose a file to begin. The schedule below is an example, not extracted results."}
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleScan}
              disabled={!selectedFile || isScanning}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
            >
              {isScanning ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Scanning timetable...
                </>
              ) : (
                <>
                  <ScanLine size={18} />
                  Scan Timetable
                </>
              )}
            </button>
            <p className="text-xs text-slate-500">
              {selectedFile && isImageFile(selectedFile)
                ? "Image scans are sent to Gemini for structured extraction. PDFs stay in your browser. Review every extracted entry before confirming."
                : "PDF text is extracted in your browser. Review the OCR text before relying on parsed entries."}
            </p>
          </div>
          {selectedFile && isImageFile(selectedFile) && (
            <label className="mt-3 flex items-start gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={allowBrowserFallback}
                onChange={(event) => setAllowBrowserFallback(event.target.checked)}
                className="mt-0.5"
              />
              If Gemini is unavailable, retry this image with browser-only Tesseract OCR instead.
            </label>
          )}
          <label className="mt-4 flex w-fit items-center gap-2 text-xs font-medium text-slate-600">
            Browser OCR period columns
            <input
              type="number"
              min={1}
              max={12}
              value={periodCount}
              onChange={(event) => {
                invalidateScan();
                setPeriodCount(Math.max(1, Math.min(12, Number(event.target.value) || 1)));
              }}
              className="w-16 rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </label>

          {isScanning && (
            <div
              className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3"
              role="status"
              aria-live="polite"
            >
              <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                <span className="truncate font-medium text-orange-900">
                  {ocrStatus || "Preparing OCR"}
                </span>
                <span className="shrink-0 font-semibold text-orange-800">
                  {ocrProgress}%
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-orange-100"
                role="progressbar"
                aria-label="OCR processing progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={ocrProgress}
              >
                <div
                  className="h-full rounded-full bg-orange-500 transition-[width] duration-300"
                  style={{ width: `${ocrProgress}%` }}
                />
              </div>
            </div>
          )}

          {successMessage && !isScanning && (
            <div
              role="status"
              className="mt-4 flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <p>{successMessage}</p>
              <button
                type="button"
                onClick={handleScan}
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 sm:self-auto"
              >
                <RotateCcw size={15} />
                Scan Again
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                <p>{errorMessage}</p>
              </div>
              {selectedFile && canRetryScan && (
                <button
                  type="button"
                  onClick={handleScan}
                  disabled={isScanning}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md px-2 py-1 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 sm:self-auto"
                >
                  <RotateCcw size={15} />
                  Retry Scan
                </button>
              )}
            </div>
          )}
        </div>

        <aside className="flex flex-col justify-between rounded-2xl border border-orange-100 bg-orange-50/70 p-5 sm:p-7">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-orange-700 ring-1 ring-orange-100">
              <Sparkles size={14} />
              Built for your day
            </span>
            <h2 className="mt-5 text-xl font-bold text-slate-900">
              Make room for a better break.
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              A timetable can make it easier to spot the gaps between lectures and plan food around your schedule.
            </p>
          </div>
          <div className="mt-7 flex items-center gap-3 rounded-xl bg-white p-4 ring-1 ring-orange-100">
            <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
              <Check size={18} />
            </div>
            <p className="text-sm leading-5 text-slate-600">
              Review and edit your timetable entries at any time.
            </p>
          </div>
        </aside>
      </section>

      {extractedText !== null && (
        <details className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
            <span>
              <span className="block font-semibold text-slate-900">
                {scanEngine === "gemini" ? "Gemini extraction details" : "Raw browser OCR text"}
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                {scanEngine === "gemini"
                  ? "Structured results are editable and still require review."
                  : "Actual extracted text; grid parsing is a separate best-effort step."}
              </span>
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              OCR complete
            </span>
          </summary>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words border-t border-slate-100 bg-slate-50 p-5 text-sm leading-6 text-slate-700">
            {extractedText}
          </pre>
        </details>
      )}

      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Extracted Timetable
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {timetableSource === "demo"
                ? "Edit this clearly labeled example, or scan a timetable to replace it with parsed entries."
                : "Review and edit the time slots and class entries. OCR parsing may need corrections."}
            </p>
            {structuredTimetable && (
              <div className="mt-2 space-y-1 text-xs text-slate-500">
                <p>
                  Grid mapping: {structuredTimetable.days.length} weekday columns · {structuredTimetable.periods.filter((period) => !period.needsReview).length} of {structuredTimetable.periods.length} period headers have usable time ranges.
                </p>
                {structuredTimetable.mergedEntries.length > 0 && (
                  <p>{structuredTimetable.mergedEntries.length} merged class or break region{structuredTimetable.mergedEntries.length === 1 ? "" : "s"} preserved for confirmation.</p>
                )}
                {structuredTimetable.unmappedWeekdayLabels?.length ? (
                  <p className="text-amber-700">Review unrecognized day labels: {structuredTimetable.unmappedWeekdayLabels.join(", ")}.</p>
                ) : null}
              </div>
            )}
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            {timetableSource === "ocr" ? (
              <>
                <Check size={14} className="text-emerald-600" />
                Parsed from OCR · review entries
              </>
            ) : timetableSource === "manual" ? (
              <>
                <AlertCircle size={14} />
                Manual entries · parser needs review
              </>
            ) : (
              <>
                <AlertCircle size={14} />
                Demonstration data · not OCR results
              </>
            )}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase text-slate-500">
                    Time
                  </th>
                  {displayDays.map((day, dayIndex) => (
                    <th
                      key={day}
                      className="px-3 py-3 text-xs font-semibold uppercase text-slate-500"
                    >
                      <select
                        value={day}
                        onChange={(event) => changeDay(dayIndex, event.target.value as Weekday)}
                        aria-label={`Correct day for column ${dayIndex + 1}`}
                        className="max-w-28 bg-transparent text-xs font-semibold uppercase text-slate-600 outline-none"
                      >
                        {supportedWeekdays.map((option) => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timetable.map((row, rowIndex) => (
                  <tr key={`${row.time}-${rowIndex}`} className="border-b border-slate-100 last:border-0">
                    <th className="sticky left-0 bg-white px-2 py-1.5 text-xs font-medium text-slate-500">
                      <input
                        value={row.time}
                        onChange={(event) => updateTime(rowIndex, event.target.value)}
                        aria-label={`Time slot ${rowIndex + 1}`}
                        placeholder="Time slot"
                        className="w-32 rounded-md border border-transparent bg-transparent px-2 py-2 text-xs outline-none transition focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100"
                      />
                    </th>
                    {displayDays.map((day) => (
                      <td key={day} className="px-2 py-1.5">
                        <div className="flex min-w-28 items-center gap-1">
                          <input
                            value={row[day]}
                            onChange={(event) =>
                              updateEntry(rowIndex, day, event.target.value)
                            }
                            aria-label={`${day}, ${row.time}`}
                            placeholder="Free"
                            title={row.kind?.[day] === "unknown"
                              ? "Unreadable timetable cell. It is not treated as free time."
                              : row.kind?.[day] === "break"
                                ? "Recognized break period; it will not be added as a class."
                                : row.source?.[day] === "manual"
                              ? "Manually corrected"
                              : row.needsReview?.[day]
                                ? `Needs review · ${Math.round((row.confidence?.[day] ?? 0) * 100)}% OCR confidence`
                                : "OCR text"}
                            className={`w-full min-w-0 rounded-md border px-2 py-2 text-sm outline-none transition placeholder:text-emerald-600/70 focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100 ${
                              row.kind?.[day] === "unknown"
                                ? "border-rose-300 bg-rose-50 text-slate-800"
                                : row.kind?.[day] === "break"
                                  ? "border-sky-200 bg-sky-50 text-sky-800"
                                  : row.needsReview?.[day]
                                    ? "border-amber-300 bg-amber-50 text-slate-800"
                                : row[day]
                                  ? "border-transparent bg-slate-50 text-slate-700"
                                  : "border-transparent bg-emerald-50/70 text-emerald-700"
                            }`}
                          />
                          {row.needsReview?.[day] && (
                            <span
                              title={`Needs review · ${Math.round((row.confidence?.[day] ?? 0) * 100)}% OCR confidence`}
                              className="shrink-0 text-amber-600"
                            >
                              <AlertTriangle size={15} />
                            </span>
                          )}
                          {row.mergedGroup?.[day] && (
                            <span title="Part of one merged timetable region" className="shrink-0 text-sky-600">↔</span>
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
                {timetable.length === 0 && (
                  <tr>
                    <td colSpan={displayDays.length + 1} className="px-4 py-8 text-center text-sm text-slate-500">
                      No time slots could be confidently parsed. Add rows and use the extraction details above to fill them in.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <Users size={15} className="shrink-0 text-slate-400" />
              {timetableSource === "demo"
                ? "Example schedule only; it is not based on the uploaded file."
                : "Edits are saved in this browser when you confirm the timetable."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={startBlankTimetable} className="rounded-md px-2 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Start blank draft</button>
              <button type="button" onClick={addTimeSlot} className="inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-orange-700 hover:bg-orange-50">
                <Plus size={16} />
                Add time slot
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Amber markers need review. Changing an entry marks that cell as manually corrected.
            </p>
            <button
              type="button"
              disabled={timetable.length === 0}
              onClick={confirmTimetable}
              className="inline-flex w-fit items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Check size={17} />
              {confirmed ? "Timetable Confirmed" : "Confirm Timetable"}
            </button>
          </div>
          {confirmationError && <p role="alert" className="border-t border-slate-100 px-4 py-3 text-sm text-rose-700">{confirmationError}</p>}
          {academic.persistenceError && <p role="alert" className="border-t border-slate-100 px-4 py-3 text-sm text-rose-700">{academic.persistenceError}</p>}
        </div>
        {confirmed && (
          <p role="status" className="text-sm font-medium text-emerald-700">
            Timetable confirmed and available across academic pages for this session.
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Free Time Insights</h2>
            <p className="mt-1 text-sm text-slate-500">
              A quick view of classes and breaks in your week.
            </p>
          </div>
          <span className="w-fit rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            {academic.timetable ? "Confirmed timetable" : "Not available yet"}
          </span>
        </div>

        {!academic.timetable && <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">Confirm a timetable to see gaps between your classes.</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {insights.map((insight) => {
            const Icon = insight.icon;

            return (
              <article
                key={insight.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {insight.title}
                    </p>
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                      {insight.value}
                    </p>
                  </div>
                  <div className={`rounded-lg p-2.5 ${insight.color}`}>
                    <Icon size={20} />
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {insight.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default SyncScan;
