"use client";
import PhotoCropper from "@/components/PhotoCropper";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function RegistrationForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [confirmedPhoto, setConfirmedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [age, setAge] = useState("");
  const [tshirtSize, setTshirtSize] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi" | "">("");
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);

  const handlePhotoSelect = (file: File) => {
    console.log("Selected image:", file);

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Photo must be smaller than 5 MB.");
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    console.log("Image URL created:", imageUrl);

    setSelectedImage(imageUrl);
  };

  const handlePhotoConfirm = (file: File) => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }

    setConfirmedPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));

    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }

    setSelectedImage(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  
    if (!paymentMethod) {
      alert("Please select a payment method.");
      return;
    }
  
    if (paymentMethod === "upi" && !paymentScreenshot) {
      alert("Please upload your UPI payment screenshot.");
      return;
    }
  
    if (!confirmedPhoto) {
      alert("Please select and confirm your player photograph.");
      return;
    }
  
    if (isSubmitting) return;
  
    const supabase = createClient();
    setIsSubmitting(true);
  
    let uploadedPhotoPath: string | null = null;
    let uploadedScreenshotPath: string | null = null;
  
    try {
      const formattedName = name
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
  
      const finalSize =
        tshirtSize === "Other" ? customSize.trim() : tshirtSize;
  
      if (!finalSize) {
        throw new Error("Please enter your T-shirt size.");
      }
  
      // 1. Upload player photograph
      const filePath = `${crypto.randomUUID()}.jpg`;
  
      const { error: uploadError } = await supabase.storage
        .from("player-photos")
        .upload(filePath, confirmedPhoto, {
          contentType: "image/jpeg",
          upsert: false,
        });
  
      if (uploadError) throw uploadError;
  
      uploadedPhotoPath = filePath;
  
      // 2. Upload payment screenshot (only for UPI)
      if (paymentMethod === "upi" && paymentScreenshot) {
        const extension = paymentScreenshot.name.split(".").pop() || "jpg";
        const screenshotPath = `payments/${crypto.randomUUID()}.${extension}`;
  
        const { error: screenshotError } = await supabase.storage
          .from("payment-screenshots")
          .upload(screenshotPath, paymentScreenshot, {
            contentType: paymentScreenshot.type,
            upsert: false,
          });
  
        if (screenshotError) throw screenshotError;
  
        uploadedScreenshotPath = screenshotPath;
      }
  
      // 3. Insert player details into database
      const { error: insertError } = await supabase
        .from("players")
        .insert({
          name: formattedName,
          phone: phone,
          role: role,
          age: Number(age),
          tshirt_size: finalSize,
          photo_path: filePath,
          payment_method: paymentMethod,
          payment_screenshot_path: uploadedScreenshotPath,
        });
  
      if (insertError) throw insertError;
  
      // 4. Registration successful
      alert(
        "🎉 Registration Complete!\n\nYour registration for MPL4 Auction has been successfully submitted.\n\nStay tuned for further updates. Best of luck! 🏏"
      );
  
      // Reset form
      setName("");
      setPhone("");
      setRole("");
      setAge("");
      setTshirtSize("");
      setCustomSize("");
      setConfirmedPhoto(null);
      setPaymentMethod("");
      setPaymentScreenshot(null);
  
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
  
      setPhotoPreview(null);
  
    } catch (error) {
      console.error("Registration error:", error);
  
      // 5. Clean up uploaded files if registration failed
      if (uploadedScreenshotPath) {
        const { error: cleanupError } = await supabase.storage
          .from("payment-screenshots")
          .remove([uploadedScreenshotPath]);
  
        if (cleanupError) {
          console.error("Screenshot cleanup failed:", cleanupError);
        }
      }
  
      if (uploadedPhotoPath) {
        const { error: cleanupError } = await supabase.storage
          .from("player-photos")
          .remove([uploadedPhotoPath]);
  
        if (cleanupError) {
          console.error("Photo cleanup failed:", cleanupError);
        }
      }
  
      const message =
        error instanceof Error ? error.message : "Something went wrong.";
  
      alert(`Registration failed: ${message}`);
  
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <main className="min-h-screen bg-[#101310] text-white flex items-center justify-center p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-[#1a201b] border border-[#303b31] rounded-2xl p-7 space-y-6 shadow-xl"
      >
        <div className="text-center space-y-2">
          <p className="text-lime-400 text-xs tracking-[0.3em] font-semibold">
            MPL4 AUCTION
          </p>
          <h1 className="text-3xl font-bold">Player Registration</h1>
          <p className="text-gray-400 text-sm">
            Enter your details to participate in the auction.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Full Name</label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            className="w-full rounded-lg bg-[#101510] border border-gray-700 p-3 outline-none focus:border-lime-400"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Phone Number</label>
          <input
            required
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            placeholder="10-digit mobile number"
            className="w-full rounded-lg bg-[#101510] border border-gray-700 p-3 outline-none focus:border-lime-400"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Playing Role</label>
          <select
            required
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded-lg bg-[#101510] border border-gray-700 p-3 outline-none focus:border-lime-400"
          >
            <option value="">Select your role</option>
            <option value="All Rounder">All Rounder</option>
            <option value="Batting">Batting</option>
            <option value="Bowling">Bowling</option>
            <option value="Wicketkeeper">Wicketkeeper</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Age</label>
          <input
            required
            type="number"
            min="1"
            max="99"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="Enter your age"
            className="w-full rounded-lg bg-[#101510] border border-gray-700 p-3 outline-none focus:border-lime-400"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">T-shirt Size</label>

          <select
            required
            value={tshirtSize}
            onChange={(e) => {
              setTshirtSize(e.target.value);
              setCustomSize("");
            }}
            className="w-full rounded-lg bg-[#101510] border border-gray-700 p-3 outline-none focus:border-lime-400"
          >
            <option value="">Select your T-shirt size</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="XXL">XXL</option>
            <option value="Other">Other</option>
          </select>

          {tshirtSize === "Other" && (
            <input
              required
              type="text"
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              placeholder="Enter your T-shirt size"
              className="w-full rounded-lg bg-[#101510] border border-gray-700 p-3 outline-none focus:border-lime-400"
            />
          )}
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-300">
            Player Photograph *
          </label>

          {photoPreview ? (
            <div className="flex items-center gap-4">
              <img
                src={photoPreview}
                alt="Confirmed player photo"
                className="h-32 w-24 rounded-xl border border-[#303b31] object-cover"
              />

              <button
                type="button"
                onClick={() => {
                  if (photoPreview) {
                    URL.revokeObjectURL(photoPreview);
                  }

                  setConfirmedPhoto(null);
                  setPhotoPreview(null);
                }}
                className="text-sm text-emerald-400 hover:underline"
              >
                Change photo
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#405044] bg-[#151a16] p-8 text-center hover:border-emerald-500">
              <span className="text-3xl">📷</span>
              <span className="mt-2 text-sm font-medium">
                Choose or take a photo
              </span>
              <span className="mt-1 text-xs text-gray-500">
                Portrait · 3:4 ratio · Maximum 5 MB
              </span>

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoSelect(file);
                  e.target.value = "";
                }}
              />
            </label>
          )}

          {selectedImage && (
            <PhotoCropper
              image={selectedImage}
              onConfirm={handlePhotoConfirm}
              onCancel={() => {
                URL.revokeObjectURL(selectedImage);
                setSelectedImage(null);
              }}
            />
          )}
        </div>

        <div className="space-y-3">
          <label className="block text-sm font-medium text-gray-300">
            Payment Method *
          </label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("cash");
                setPaymentScreenshot(null);
              }}
              className={`rounded-xl border p-4 text-center transition ${
                paymentMethod === "cash"
                  ? "border-lime-400 bg-lime-400/10"
                  : "border-gray-700 bg-[#101510]"
              }`}
            >
              <span className="text-2xl">💵</span>
              <p className="mt-2 font-semibold">Cash</p>
              <p className="text-xs text-gray-400">Pay in person</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod("upi");
                setPaymentScreenshot(null);
              }}
              className={`rounded-xl border p-4 text-center transition ${
                paymentMethod === "upi"
                  ? "border-lime-400 bg-lime-400/10"
                  : "border-gray-700 bg-[#101510]"
              }`}
            >
              <span className="text-2xl">📱</span>
              <p className="mt-2 font-semibold">UPI</p>
              <p className="text-xs text-gray-400">Pay using QR code</p>
            </button>
          </div>

          {!paymentMethod && (
            <p className="text-xs text-gray-500">
              Please select your preferred payment method.
            </p>
          )}

          {paymentMethod === "cash" && (
            <div className="rounded-lg border border-gray-700 bg-[#151a16] p-3 text-sm text-gray-300">
              💵 You can pay the registration fee in cash to the organizers.
            </div>
          )}

          {paymentMethod === "upi" && (
            <div className="rounded-xl border border-gray-700 bg-[#151a16] p-4 space-y-4">
              <div className="text-center">
                <h3 className="font-semibold text-white text-lg">
                  Scan & Pay ₹1,500
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  Scan this QR code using any UPI application.
                </p>
              </div>

              <div className="flex justify-center">
                <div className="bg-white rounded-xl p-3">
                  <img
                    src="/QRCode.jpeg"
                    alt="UPI Payment QR Code"
                    className="w-56 h-56 object-contain"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-300">
                  Payment Screenshot *
                </label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (!file) return;

                    if (
                      !["image/jpeg", "image/png", "image/webp"].includes(
                        file.type,
                      )
                    ) {
                      alert("Please upload a JPG, PNG or WEBP image.");
                      e.target.value = "";
                      return;
                    }

                    if (file.size > 5 * 1024 * 1024) {
                      alert("Screenshot must be smaller than 5 MB.");
                      e.target.value = "";
                      return;
                    }

                    setPaymentScreenshot(file);
                    e.target.value = "";
                  }}
                  className="block w-full text-sm text-gray-400 file:mr-3 file:rounded-lg file:border-0 file:bg-lime-400 file:px-4 file:py-2 file:font-semibold file:text-black hover:file:bg-lime-300"
                />

                {paymentScreenshot && (
                  <div className="flex items-center justify-between rounded-lg bg-[#202820] p-3">
                    <p className="text-sm text-emerald-400 truncate">
                      ✓ {paymentScreenshot.name}
                    </p>

                    <button
                      type="button"
                      onClick={() => setPaymentScreenshot(null)}
                      className="text-xs text-red-400 hover:underline ml-2"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <p className="text-xs text-gray-500">
                  Upload your payment confirmation screenshot (maximum 5 MB).
                </p>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-lime-400 py-3 font-bold text-black hover:bg-lime-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Submitting..." : "Submit Registration →"}
        </button>
      </form>
    </main>
  );
}
