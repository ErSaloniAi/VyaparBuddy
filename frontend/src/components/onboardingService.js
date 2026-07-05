import { apiClient } from "./apiClient";

/**
 * Service to handle one-time data onboarding.
 */
export const onboardingService = {
  /**
   * Posts the initial business data to the backend.
   * @param {object} payload - The onboarding data payload.
   */
  postOnboardingData: (payload) => {
    return apiClient.post("/sales/onboarding/", payload);
  },
};