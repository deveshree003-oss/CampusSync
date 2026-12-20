import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { saveTimetable } from "../services/timetableApi";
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
  type LucideIcon,
} from "lucide-react";
import { scanTimetable } from "../services/timetableOcr";
import {
  parseTimetableGrid,
  weekdays,
  type ReviewableTimetableRow,
  type StructuredTimetable,
  type Weekday,
} from "../services/timetableParser";
import type { NormalizedRegion } from "../services/timetableImage";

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

const insights: {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  color: string;
}[] = [
  {
    title: "Total classes",
    value: "18",
    description: "Across the sample week",
    icon: BookOpen,
    color: "bg-orange-100 text-orange-600",
  },
  {
    title: "Free time slots",
    value: "12",
    description: "Gaps in the sample schedule",
    icon: CalendarDays,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    title: "Longest available break",
    value: "2h 15m",
    description: "Sample opening between classes",
    icon: Clock3,
    color: "bg-sky-100 text-sky-700",
  },
];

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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [structuredTimetable, setStructuredTimetable] = useState<StructuredTimetable | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const DEMO_STUDENT_ID = 6;
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("");
  const [timetableSource, setTimetableSource] = useState<"demo" | "ocr" | "manual">("demo");
  const [displayDays, setDisplayDays] = useState<Weekday[]>([...weekdays]);
  const [timetable, setTimetable] = useState<ReviewableTimetableRow[]>(initialTimetable);

  useEffect(() => {
    if (!selectedFile || (!isImageFile(selectedFile) && !isPdfFile(selectedFile))) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const selectFile = (file?: File) => {
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setExtractedText(null);
    setStructuredTimetable(null);
    setConfirmed(false);
    setIsScanning(false);
    setOcrProgress(0);
    setOcrStatus("");
    setTimetable(initialTimetable.map((row) => ({ ...row })));
    setTimetableSource("demo");
    setCropRegion({ x: 0, y: 0, width: 1, height: 1 });
    setImageDimensions(null);
    setDisplayDays([...weekdays]);

    if (!isSupportedFile(file)) {
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setErrorMessage("That file type is not supported. Choose a PNG, JPG, JPEG, or PDF.");
      return;
    }

    setSelectedFile(file);
  };

  const removeFile = () => {
    setSelectedFile(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setExtractedText(null);
    setStructuredTimetable(null);
    setConfirmed(false);
    setIsScanning(false);
    setOcrProgress(0);
    setOcrStatus("");
    setTimetable(initialTimetable.map((row) => ({ ...row })));
    setTimetableSource("demo");
    setCropRegion({ x: 0, y: 0, width: 1, height: 1 });
    setImageDimensions(null);
    setDisplayDays([...weekdays]);
    if (inputRef.current) inputRef.current.value = "";
  };

const handleConfirmTimetable = async () => {
  if (isSaving || isScanning || confirmed) {
    return;
  }

  setSaveError(null);

  if (timetableSource === "demo") {
    setSaveError(
      "Upload or manually create your timetable before saving."
    );
    return;
  }

  if (timetable.length === 0) {
    setSaveError("No timetable entries available.");
    return;
  }

  const approved = window.confirm(
    "Save this timetable? This will replace your previously saved weekly schedule."
  );

  if (!approved) {
    return;
  }

  setIsSaving(true);

  try {
    await saveTimetable(
      DEMO_STUDENT_ID,
      timetable
    );

    setConfirmed(true);
  } catch (error) {
    setConfirmed(false);

    setSaveError(
      error instanceof Error
        ? error.message
        : "Failed to save timetable. Please try again."
    );
  } finally {
    setIsSaving(false);
  }
};

  const handleScan = async () => {
    if (!selectedFile || isScanning) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setConfirmed(false);
    setIsScanning(true);
    setOcrProgress(0);
    setOcrStatus("Preparing OCR");

    try {
      const result = await scanTimetable(selectedFile, ({ progress, status }) => {
        setOcrProgress(progress);
        setOcrStatus(status);
      }, isImageFile(selectedFile) ? cropRegion : undefined);
      setExtractedText(result.rawText);

      const parsedTimetable = parseTimetableGrid(
        result.words,
        result.width,
        result.height,
        periodCount,
      );
      setStructuredTimetable(parsedTimetable);
      const recognizedEntries = parsedTimetable.entries.filter((entry) => entry.subject);
      if (recognizedEntries.length > 0) {
        setTimetable(parsedTimetable.rows);
        setTimetableSource("ocr");
        setDisplayDays([...weekdays]);
        setSuccessMessage(
          `Text extracted from ${selectedFile.name}. ${recognizedEntries.length} cells contain recognized text; ${parsedTimetable.entries.filter((entry) => entry.needsReview).length} need review.`,
        );
      } else {
        setTimetable([]);
        setTimetableSource("manual");
        setSuccessMessage(
          `Text extracted from ${selectedFile.name}, but no timetable cells could be confidently located. Use the raw text and add rows manually.`,
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The timetable could not be scanned.",
      );
    } finally {
      setIsScanning(false);
    }
  };

  const updateEntry = (rowIndex: number, day: Weekday, value: string) => {
    setConfirmed(false);
    setTimetable((current) =>
      current.map((row, index) =>
        index === rowIndex
          ? {
              ...row,
              [day]: value,
              needsReview: { ...row.needsReview, [day]: !value.trim() },
              source: { ...row.source, [day]: "manual" },
            }
          : row,
      ),
    );
  };

  const updateTime = (rowIndex: number, value: string) => {
    setConfirmed(false);
    setTimetable((current) =>
      current.map((row, index) =>
        index === rowIndex ? { ...row, time: value } : row,
      ),
    );
  };

  const addTimeSlot = () => {
    setConfirmed(false);
    setTimetable((current) => [...current, createEmptyTimetableRow()]);
    setTimetableSource((current) => (current === "demo" ? "manual" : current));
  };

  const changeDay = (dayIndex: number, nextDay: Weekday) => {
    const currentDay = displayDays[dayIndex];
    if (currentDay === nextDay) return;
    const otherIndex = displayDays.indexOf(nextDay);

    setTimetable((current) =>
      current.map((row) => {
        const updated = { ...row };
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
              Add a clear image or PDF to get started. Your file stays in this browser.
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
                  No timetable uploaded yet. Choose a file to begin. The schedule and insights below are demonstration data, not extracted results.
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
              Text is extracted in your browser. Review the OCR text before relying on parsed entries.
            </p>
          </div>
          <label className="mt-4 flex w-fit items-center gap-2 text-xs font-medium text-slate-600">
            Period columns in the grid
            <input
              type="number"
              min={1}
              max={12}
              value={periodCount}
              onChange={(event) =>
                setPeriodCount(Math.max(1, Math.min(12, Number(event.target.value) || 1)))
              }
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
              {selectedFile && (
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
              <span className="block font-semibold text-slate-900">Raw OCR Text</span>
              <span className="mt-1 block text-xs text-slate-500">
                Actual extracted text; grid parsing is a separate best-effort step.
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
              <p className="mt-2 text-xs text-slate-500">
                Grid mapping: {structuredTimetable.days.length} day rows · {structuredTimetable.periods.filter((period) => !period.needsReview).length} of {structuredTimetable.periods.length} period headers read with usable time ranges.
              </p>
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
                        {weekdays.map((option) => (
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
                            title={row.source?.[day] === "manual"
                              ? "Manually corrected"
                              : row.needsReview?.[day]
                                ? `Needs review · ${Math.round((row.confidence?.[day] ?? 0) * 100)}% OCR confidence`
                                : "OCR text"}
                            className={`w-full min-w-0 rounded-md border px-2 py-2 text-sm outline-none transition placeholder:text-emerald-600/70 focus:border-orange-300 focus:bg-white focus:ring-2 focus:ring-orange-100 ${
                              row.needsReview?.[day]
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
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
                {timetable.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                      No time slots could be confidently parsed. Add rows and use the raw OCR text above to fill them in.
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
                : "Edits are kept in this page session and are not saved to a server."}
            </p>
            <button
              type="button"
              onClick={addTimeSlot}
              className="inline-flex w-fit items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-semibold text-orange-700 hover:bg-orange-50"
            >
              <Plus size={16} />
              Add time slot
            </button>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Amber markers need review. Changing an entry marks that cell as manually corrected.
            </p>
            <button
              type="button"
              
              onClick={handleConfirmTimetable}
              disabled={
                 isSaving ||
                 isScanning ||
                 confirmed ||
                 timetableSource === "demo" ||
                 timetable.length === 0
              }
              className="inline-flex w-fit items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Check size={17} />
              {isSaving
                ? "Saving Timetable..."
                : confirmed
                  ? "Timetable Saved"
                  : "Confirm & Save Timetable"}
            </button>
          </div>
        </div>
        {saveError && (
  <div
    role="alert"
    className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
  >
    {saveError}
  </div>
)}
        {confirmed && (
          <p role="status" className="text-sm font-medium text-emerald-700">
            Timetable successfully saved to CampusSync.
            SyncPulse can now use your academic schedule
            to recommend suitable delivery windows.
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
            Demo insights
          </span>
        </div>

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