
"use client";

import { useCallback, useState } from "react";
import Cropper from "react-easy-crop";

type PhotoCropperProps = {
  image: string;
  onConfirm: (file: File) => void;
  onCancel: () => void;
};

type Area = {
  x: number;
  y: number;
  width: number;
  height: number;
};

async function createCroppedImage(
  imageSrc: string,
  crop: Area
): Promise<File> {
  const image = new Image();

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Could not load image"));

    image.src = imageSrc;
  });

  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1200;

  const ctx = canvas.getContext("2d");

  if (!ctx) throw new Error("Canvas is not supported");

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    900,
    1200
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Image conversion failed")),
      "image/jpeg",
      0.88
    );
  });

  return new File([blob], "player-photo.jpg", {
    type: "image/jpeg",
  });
}

export default function PhotoCropper({
  image,
  onConfirm,
  onCancel,
}: PhotoCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);

  const onCropComplete = useCallback(
    (_: Area, croppedAreaPixels: Area) => {
      setCroppedArea(croppedAreaPixels);
    },
    []
  );

  const handleConfirm = async () => {
    if (!croppedArea) return;

    try {
      setProcessing(true);
      const file = await createCroppedImage(image, croppedArea);
      onConfirm(file);
    } catch (error) {
      console.error(error);
      alert("Could not crop this image. Please try another photo.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#303b31] bg-[#1a201b] p-4 text-white">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Crop your photo</h2>

          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-3 py-1 text-gray-400 hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <div className="relative h-[min(65vh,480px)] w-full overflow-hidden rounded-xl bg-black">
          <Cropper
            image={image}
            crop={crop}
            zoom={zoom}
            aspect={3 / 4}
            minZoom={1}
            maxZoom={3}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex justify-between text-sm text-gray-300">
            <span>Zoom</span>
            <span>{zoom.toFixed(1)}x</span>
          </div>

          <input
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
        </div>

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-gray-600 py-3 text-sm font-medium"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={!croppedArea || processing}
            className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {processing ? "Processing..." : "✓ Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
