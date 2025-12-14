import apiClient from "./apiClient";

// ============================================
// User Deletion Email
// ============================================

export interface SendDeletionEmailInput {
  email: string;
  userName: string;
}

export interface SendDeletionEmailResponse {
  success: boolean;
  message: string;
}

export const sendDeletionEmail = async (
  input: SendDeletionEmailInput
): Promise<SendDeletionEmailResponse> => {
  return apiClient.fetch<SendDeletionEmailResponse>("/users/send-deletion-email", {
    method: "POST",
    body: JSON.stringify(input),
  });
};

// ============================================
// User Account Deletion
// ============================================

export interface DeleteUserResponse {
  success: boolean;
  message: string;
}

export const deleteUser = async (
  idToken: string
): Promise<DeleteUserResponse> => {
  return apiClient.fetch<DeleteUserResponse>("/users/me", {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${idToken}`,
    },
  });
};
