"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Certification,
  getCertificationsByUserId,
  deleteCertification,
  CERTIFICATION_CATEGORIES,
  SERVER_BASE_URL,
} from "@/lib/certification.api";
import { useAuth } from "@/contexts/AuthContext";
import AddCertificationForm from "@/components/addCertificationForm";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Award, Trash2, Edit, EyeOff, X } from "lucide-react";

export default function CertificationList() {
  const { user } = useAuth();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValues, setEditingValues] = useState<Partial<Certification>>();
  const [showAddForm, setShowAddForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [enlargedImage, setEnlargedImage] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    if (user?.uid) loadCertifications();
  }, [user]);

  const loadCertifications = async () => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      const data = await getCertificationsByUserId(user.uid);
      setCertifications(data);
    } catch (error) {
      console.error("Failed to load certifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this certification?")) {
      try {
        await deleteCertification(id);
        loadCertifications();
      } catch (error) {
        console.error("Failed to delete certification:", error);
        alert("Failed to delete certification. Please try again.");
      }
    }
  };

  const isExpired = (cert: Certification) => {
    if (cert.doesNotExpire) return false;
    if (!cert.expirationDate) return false;
    return new Date(cert.expirationDate) < new Date();
  };

  const getCategoryLabel = (cert: Certification) => {
    // If it's "other" category and has a custom category, use that
    if ((!cert.category || cert.category === "other") && cert.customCategory) {
      return cert.customCategory;
    }
    const found = CERTIFICATION_CATEGORIES.find((c) => c.value === cert.category);
    return found?.label || "Other";
  };

  const getCategoryColor = (category?: string) => {
    const colors: Record<string, string> = {
      coding: "bg-blue-100 text-blue-800",
      cloud: "bg-purple-100 text-purple-800",
      data: "bg-green-100 text-green-800",
      design: "bg-pink-100 text-pink-800",
      business: "bg-yellow-100 text-yellow-800",
      security: "bg-red-100 text-red-800",
      devops: "bg-orange-100 text-orange-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[category || "other"] || colors.other;
  };

  const getBadgeImageUrl = (url?: string) => {
    if (!url) return null;
    // If it's a local upload path, prepend the server URL
    if (url.startsWith("/uploads")) {
      return `${SERVER_BASE_URL}${url}`;
    }
    return url;
  };

  const filteredCertifications = filterCategory
    ? certifications.filter((c) => {
        // Handle "other" filter to match null/undefined categories as well
        if (filterCategory === "other") {
          return !c.category || c.category === "other";
        }
        return c.category === filterCategory;
      })
    : certifications;

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-2 text-slate-500">Loading certifications...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Add Button and Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="text-white px-4 py-2 rounded bg-[#3bafba] hover:bg-[#34a0ab]"
          >
            {showAddForm ? "Cancel" : "+ Add Certification"}
          </button>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="border p-2 rounded text-sm"
          >
            <option value="">All Categories</option>
            {CERTIFICATION_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-gray-500">
          {filteredCertifications.length} certification
          {filteredCertifications.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <AddCertificationForm
          onSuccess={() => {
            loadCertifications();
            setShowAddForm(false);
          }}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {/* Certifications List */}
      {filteredCertifications.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <Award className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">
            No certifications yet
          </h3>
          <p className="text-gray-500 mt-1">
            Add certifications from platforms like HackerRank, LeetCode,
            Coursera, and more.
          </p>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-4 text-[#3bafba] hover:text-[#34a0ab] font-medium"
            >
              + Add your first certification
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredCertifications.map((cert) => (
            <div
              key={cert.id}
              className={`border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow ${
                isExpired(cert) ? "border-red-300 bg-red-50" : "border-gray-200"
              } ${cert.isVisible === false ? "opacity-70" : ""}`}
            >
              <div className="flex gap-4">
                {/* Badge Image */}
                {getBadgeImageUrl(cert.badgeImageUrl) && (
                  <div className="flex-shrink-0">
                    <Image
                      src={getBadgeImageUrl(cert.badgeImageUrl)!}
                      alt={`${cert.name} badge`}
                      width={64}
                      height={64}
                      className="w-16 h-16 object-contain rounded cursor-pointer hover:opacity-80 transition-opacity"
                      title="Click to enlarge"
                      onClick={() => setEnlargedImage({
                        url: getBadgeImageUrl(cert.badgeImageUrl)!,
                        name: cert.name
                      })}
                    />
                  </div>
                )}

                {/* Main Content */}
                <div className="flex-grow min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-lg truncate">
                        {cert.name}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {cert.issuingOrganization}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {cert.isVisible === false && (
                        <span title="Hidden from public profile">
                          <EyeOff className="w-4 h-4 text-gray-400" />
                        </span>
                      )}
                      {cert.verificationUrl && (
                        <a
                          href={cert.verificationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800"
                          title="Verify certification"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                      <button
                        onClick={() => {
                          setEditingId(cert.id!);
                          setEditingValues(cert);
                        }}
                        className="text-gray-600 hover:text-blue-600"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(cert.id!)}
                        className="text-gray-600 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Meta info */}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge className={getCategoryColor(cert.category)}>
                      {getCategoryLabel(cert)}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      Earned {new Date(cert.issueDate).toLocaleDateString()}
                    </span>
                    {cert.score && (
                      <span className="text-sm font-medium text-green-600">
                        Score: {cert.score}
                      </span>
                    )}
                    {cert.percentile && (
                      <span className="text-sm font-medium text-purple-600">
                        Top {100 - cert.percentile}%
                      </span>
                    )}
                    {isExpired(cert) && (
                      <Badge variant="destructive">Expired</Badge>
                    )}
                  </div>

                  {/* Description */}
                  {cert.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {cert.description}
                    </p>
                  )}

                  {/* Skills Validated */}
                  {cert.skillsValidated && cert.skillsValidated.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {cert.skillsValidated.map((skill, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal/Form */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <h3 className="text-lg font-semibold mb-4">Edit Certification</h3>
            <AddCertificationForm
              editingId={editingId}
              defaultValues={editingValues}
              onCancel={() => setEditingId(null)}
              onSuccess={() => {
                setEditingId(null);
                loadCertifications();
              }}
            />
          </div>
        </div>
      )}

      {/* Enlarged Image Modal */}
      {enlargedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setEnlargedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]">
            <button
              onClick={() => setEnlargedImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
              title="Close"
            >
              <X className="w-8 h-8" />
            </button>
            <Image
              src={enlargedImage.url}
              alt={`${enlargedImage.name} certificate`}
              width={1200}
              height={900}
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <p className="text-white text-center mt-3 text-lg font-medium">
              {enlargedImage.name}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
