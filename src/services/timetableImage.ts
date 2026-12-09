export interface NormalizedRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

function estimateSkewAngle(canvas: HTMLCanvasElement) {
  const sample = window.document.createElement("canvas");
  const scale = Math.min(1, 640 / canvas.width);
  sample.width = Math.max(1, Math.round(canvas.width * scale));
  sample.height = Math.max(1, Math.round(canvas.height * scale));
  const sampleContext = sample.getContext("2d", { willReadFrequently: true });
  if (!sampleContext) return 0;

  sampleContext.drawImage(canvas, 0, 0, sample.width, sample.height);
  const { data } = sampleContext.getImageData(0, 0, sample.width, sample.height);
  const centerX = sample.width / 2;
  const centerY = sample.height / 2;
  const step = Math.max(1, Math.floor(sample.width / 320));
  const scoreAt = (angle: number) => {
    const radians = (angle * Math.PI) / 180;
    const rowCounts = new Uint32Array(sample.height);

    for (let y = 0; y < sample.height; y += step) {
      for (let x = 0; x < sample.width; x += step) {
        const index = (y * sample.width + x) * 4;
        const luminance =
          data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;

        if (luminance < 150) {
          const rotatedY = Math.round(
            -(x - centerX) * Math.sin(radians) +
              (y - centerY) * Math.cos(radians) +
              centerY,
          );
          if (rotatedY >= 0 && rotatedY < rowCounts.length) rowCounts[rotatedY] += 1;
        }
      }
    }

    return rowCounts.reduce((score, count) => score + count * count, 0);
  };

  const baseline = scoreAt(0);
  let bestAngle = 0;
  let bestScore = baseline;

  for (let angle = -4; angle <= 4; angle += 0.5) {
    const score = scoreAt(angle);
    if (score > bestScore) {
      bestScore = score;
      bestAngle = angle;
    }
  }

  return bestScore > baseline * 1.025 ? bestAngle : 0;
}

function otsuThreshold(histogram: Uint32Array, pixelCount: number) {
  let totalBrightness = 0;
  for (let brightness = 0; brightness < histogram.length; brightness += 1) {
    totalBrightness += brightness * histogram[brightness];
  }

  let backgroundWeight = 0;
  let backgroundBrightness = 0;
  let bestVariance = 0;
  let threshold = 160;

  for (let brightness = 0; brightness < histogram.length; brightness += 1) {
    backgroundWeight += histogram[brightness];
    if (backgroundWeight === 0) continue;

    const foregroundWeight = pixelCount - backgroundWeight;
    if (foregroundWeight === 0) break;

    backgroundBrightness += brightness * histogram[brightness];
    const backgroundMean = backgroundBrightness / backgroundWeight;
    const foregroundMean =
      (totalBrightness - backgroundBrightness) / foregroundWeight;
    const variance =
      backgroundWeight *
      foregroundWeight *
      (backgroundMean - foregroundMean) ** 2;

    if (variance > bestVariance) {
      bestVariance = variance;
      threshold = brightness;
    }
  }

  return threshold;
}

export function preprocessCanvas(
  source: HTMLCanvasElement,
  region?: NormalizedRegion,
) {
  const x = Math.max(0, Math.min(1, region?.x ?? 0));
  const y = Math.max(0, Math.min(1, region?.y ?? 0));
  const width = Math.min(1 - x, Math.max(0.05, region?.width ?? 1));
  const height = Math.min(1 - y, Math.max(0.05, region?.height ?? 1));
  const cropX = Math.floor(x * source.width);
  const cropY = Math.floor(y * source.height);
  const cropWidth = Math.max(1, Math.floor(width * source.width));
  const cropHeight = Math.max(1, Math.floor(height * source.height));
  const crop = window.document.createElement("canvas");
  crop.width = cropWidth;
  crop.height = cropHeight;
  const cropContext = crop.getContext("2d", { willReadFrequently: true });

  if (!cropContext) {
    throw new Error("This browser could not prepare the timetable image.");
  }

  cropContext.drawImage(
    source,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    0,
    0,
    cropWidth,
    cropHeight,
  );

  const skewAngle = estimateSkewAngle(crop);
  const scale = Math.min(3, Math.max(1, 2200 / crop.width));
  const processed = window.document.createElement("canvas");
  processed.width = Math.ceil(crop.width * scale);
  processed.height = Math.ceil(crop.height * scale);
  const context = processed.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("This browser could not create the OCR image.");
  }

  context.fillStyle = "white";
  context.fillRect(0, 0, processed.width, processed.height);
  context.save();
  context.translate(processed.width / 2, processed.height / 2);
  context.rotate((skewAngle * Math.PI) / 180);
  context.drawImage(crop, -processed.width / 2, -processed.height / 2, processed.width, processed.height);
  context.restore();

  const image = context.getImageData(0, 0, processed.width, processed.height);
  const histogram = new Uint32Array(256);

  for (let index = 0; index < image.data.length; index += 4) {
    const gray = Math.round(
      image.data[index] * 0.299 +
        image.data[index + 1] * 0.587 +
        image.data[index + 2] * 0.114,
    );
    const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.35 + 128));
    image.data[index] = contrasted;
    image.data[index + 1] = contrasted;
    image.data[index + 2] = contrasted;
    histogram[Math.round(contrasted)] += 1;
  }

  const threshold = otsuThreshold(histogram, processed.width * processed.height);
  for (let index = 0; index < image.data.length; index += 4) {
    const value = image.data[index] > threshold ? 255 : 0;
    image.data[index] = value;
    image.data[index + 1] = value;
    image.data[index + 2] = value;
  }

  context.putImageData(image, 0, 0);
  crop.width = 0;
  crop.height = 0;

  return processed;
}