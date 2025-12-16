"use client";

import { useState, useRef } from "react";
import NextImage from "next/image";
import {
  createCertification,
  updateCertification,
  uploadBadgeImage,
  Certification,
  CertificationCategory,
  CERTIFICATION_CATEGORIES,
  POPULAR_PLATFORMS,
  SERVER_BASE_URL,
} from "@/lib/certification.api";
import { Upload, X, Image as ImageIcon } from "lucide-react";

type Props = {
  onSuccess?: () => void;
  editingId?: string | null;
  defaultValues?: Partial<Certification>;
  onCancel?: () => void;
};

export default function AddCertificationForm({
  onSuccess,
  editingId,
  defaultValues,
  onCancel,
}: Props) {
  const [formData, setFormData] = useState({
    name: defaultValues?.name || "",
    issuingOrganization: defaultValues?.issuingOrganization || "",
    issueDate: defaultValues?.issueDate
      ? new Date(defaultValues.issueDate).toISOString().split("T")[0]
      : "",
    expirationDate: defaultValues?.expirationDate
      ? new Date(defaultValues.expirationDate).toISOString().split("T")[0]
      : "",
    doesNotExpire: defaultValues?.doesNotExpire ?? true,
    category: defaultValues?.category || ("other" as CertificationCategory),
    customCategory: defaultValues?.customCategory || "",
    description: defaultValues?.description || "",
    badgeImageUrl: defaultValues?.badgeImageUrl || "",
    verificationUrl: defaultValues?.verificationUrl || "",
    credentialId: defaultValues?.credentialId || "",
    score: defaultValues?.score || "",
    percentile: defaultValues?.percentile?.toString() || "",
    skillsValidated: defaultValues?.skillsValidated?.join(", ") || "",
    isVisible: defaultValues?.isVisible ?? true,
  });

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    defaultValues?.badgeImageUrl
      ? defaultValues.badgeImageUrl.startsWith("/uploads")
        ? `${SERVER_BASE_URL}${defaultValues.badgeImageUrl}`
        : defaultValues.badgeImageUrl
      : null
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const target = e.currentTarget;
    const value =
      target instanceof HTMLInputElement && target.type === "checkbox"
        ? target.checked
        : target.value;
    setFormData((prev) => ({ ...prev, [target.name]: value }));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ["image/png", "image/jpeg", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      alert("Only PNG and JPEG images are allowed.");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be less than 5MB.");
      return;
    }

    setSelectedFile(file);
    // Create preview URL
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFormData((prev) => ({ ...prev, badgeImageUrl: "" }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const skillsArray = formData.skillsValidated
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    let badgeImageUrl = formData.badgeImageUrl || undefined;

    // Upload image if a new file was selected
    if (selectedFile) {
      try {
        setUploadingImage(true);
        const uploadResult = await uploadBadgeImage(selectedFile);
        badgeImageUrl = uploadResult.badgeImageUrl;
      } catch (error) {
        console.error("Failed to upload badge image:", error);
        alert("Failed to upload badge image. Please try again.");
        setUploadingImage(false);
        return;
      } finally {
        setUploadingImage(false);
      }
    }

    const payload: Partial<Certification> = {
      name: formData.name,
      issuingOrganization: formData.issuingOrganization,
      issueDate: new Date(formData.issueDate).toISOString(),
      doesNotExpire: formData.doesNotExpire,
      category: formData.category,
      customCategory: formData.category === "other" ? formData.customCategory || undefined : undefined,
      description: formData.description || undefined,
      badgeImageUrl,
      verificationUrl: formData.verificationUrl || undefined,
      credentialId: formData.credentialId || undefined,
      score: formData.score || undefined,
      percentile: formData.percentile
        ? parseInt(formData.percentile)
        : undefined,
      skillsValidated: skillsArray.length > 0 ? skillsArray : undefined,
      isVisible: formData.isVisible,
    };

    if (!formData.doesNotExpire && formData.expirationDate) {
      payload.expirationDate = new Date(formData.expirationDate).toISOString();
    } else {
      payload.expirationDate = undefined;
    }

    try {
      if (editingId) {
        await updateCertification(editingId, payload);
      } else {
        await createCertification(payload);
      }

      onSuccess?.();
      onCancel?.();
      if (!editingId) resetForm();
    } catch (error) {
      console.error("Failed to save certification:", error);
      alert("Failed to save certification. Please try again.");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      issuingOrganization: "",
      issueDate: "",
      expirationDate: "",
      doesNotExpire: true,
      category: "other",
      customCategory: "",
      description: "",
      badgeImageUrl: "",
      verificationUrl: "",
      credentialId: "",
      score: "",
      percentile: "",
      skillsValidated: "",
      isVisible: true,
    });
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 p-4 border rounded-lg bg-white shadow-sm"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Certification Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Certification Name *
          </label>
          <input
            name="name"
            placeholder="e.g., Python (Basic), AWS Solutions Architect"
            value={formData.name}
            onChange={handleChange}
            required
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Issuing Organization with datalist */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Issuing Organization *
          </label>
          <input
            list="platforms"
            name="issuingOrganization"
            placeholder="e.g., HackerRank, LeetCode, Coursera"
            value={formData.issuingOrganization}
            onChange={handleChange}
            required
            className="border p-2 rounded w-full"
          />
          <datalist id="platforms">
            {POPULAR_PLATFORMS.map((platform) => (
              <option key={platform} value={platform} />
            ))}
          </datalist>
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Category
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          >
            {CERTIFICATION_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Category - only shown when "Other" is selected */}
        {formData.category === "other" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Custom Category
            </label>
            <input
              name="customCategory"
              placeholder="e.g., Machine Learning, Blockchain, etc."
              value={formData.customCategory}
              onChange={handleChange}
              className="border p-2 rounded w-full"
            />
          </div>
        )}

        {/* Issue Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date Earned *
          </label>
          <input
            type="date"
            name="issueDate"
            value={formData.issueDate}
            onChange={handleChange}
            required
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Verification URL */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Verification URL
          </label>
          <input
            type="url"
            name="verificationUrl"
            placeholder="https://www.hackerrank.com/certificates/..."
            value={formData.verificationUrl}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Badge Image Upload */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Badge/Certificate Image
          </label>
          <div className="flex items-start gap-4">
            {/* Preview */}
            {previewUrl && (
              <div className="relative">
                <NextImage
                  src={previewUrl}
                  alt="Badge preview"
                  width={96}
                  height={96}
                  className="w-24 h-24 object-contain border rounded bg-gray-50"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  title="Remove image"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Upload area */}
            <div className="flex-grow">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/png,image/jpeg,image/jpg"
                onChange={handleFileSelect}
                className="hidden"
                id="badge-upload"
              />
              <label
                htmlFor="badge-upload"
                className="flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-[#3bafba] hover:bg-gray-50 transition-colors"
              >
                {uploadingImage ? (
                  <span className="text-gray-500">Uploading...</span>
                ) : (
                  <>
                    {previewUrl ? (
                      <ImageIcon className="w-5 h-5 text-gray-400" />
                    ) : (
                      <Upload className="w-5 h-5 text-gray-400" />
                    )}
                    <span className="text-sm text-gray-600">
                      {previewUrl ? "Change image" : "Upload PNG or JPEG (max 5MB)"}
                    </span>
                  </>
                )}
              </label>
            </div>
          </div>
        </div>

        {/* Score */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Score
          </label>
          <input
            name="score"
            placeholder="e.g., 95/100, Gold Badge, 5 Stars"
            value={formData.score}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Percentile */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Percentile (0-100)
          </label>
          <input
            type="number"
            name="percentile"
            min="0"
            max="100"
            placeholder="e.g., 95"
            value={formData.percentile}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Skills Validated */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Skills Validated (comma-separated)
          </label>
          <input
            name="skillsValidated"
            placeholder="e.g., Python, Data Structures, Problem Solving"
            value={formData.skillsValidated}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Description */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            name="description"
            placeholder="Describe what this certification validates..."
            value={formData.description}
            onChange={handleChange}
            rows={3}
            className="border p-2 rounded w-full"
          />
        </div>

        {/* Toggle for Advanced Options */}
        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            {showAdvanced ? "Hide" : "Show"} Advanced Options
          </button>
        </div>

        {showAdvanced && (
          <>
            {/* Credential ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Credential ID
              </label>
              <input
                name="credentialId"
                placeholder="Certificate/Credential ID"
                value={formData.credentialId}
                onChange={handleChange}
                className="border p-2 rounded w-full"
              />
            </div>

            {/* Expiration Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiration Date
              </label>
              <input
                type="date"
                name="expirationDate"
                value={formData.expirationDate}
                onChange={handleChange}
                disabled={formData.doesNotExpire}
                className="border p-2 rounded w-full"
              />
            </div>

            {/* Does Not Expire */}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="doesNotExpire"
                checked={formData.doesNotExpire}
                onChange={handleChange}
              />
              Does not expire
            </label>

            {/* Is Visible */}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="isVisible"
                checked={formData.isVisible}
                onChange={handleChange}
              />
              Show on public profile
            </label>
          </>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={uploadingImage}
          className="text-white px-4 py-2 rounded bg-[#3bafba] hover:bg-[#34a0ab] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {uploadingImage
            ? "Uploading..."
            : editingId
            ? "Update Certification"
            : "Add Certification"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={uploadingImage}
            className="bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 disabled:opacity-60"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
