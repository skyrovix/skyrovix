import { createServerFn } from "@tanstack/react-start";

export const getStudentJoinOfferFn = createServerFn({ method: "POST" })
  .inputValidator((data: { userId: string }) => data)
  .handler(async ({ data }) => {
    const { getStudentJoinOfferStatusServer } = await import("./account-join-offers.server");
    return getStudentJoinOfferStatusServer(data.userId);
  });

export const getAccountOnlyStudentsAdminFn = createServerFn({ method: "POST" })
  .inputValidator((data: { adminId: string }) => data)
  .handler(async ({ data }) => {
    const { getAccountOnlyStudentsAdminServer } = await import("./account-join-offers.server");
    return getAccountOnlyStudentsAdminServer(data.adminId);
  });

export const updateAccountJoinOfferSettingsAdminFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      adminId: string;
      isEnabled: boolean;
      minAccountAgeDays: number;
      discountPct: number;
      validityDays: number;
      emailSubject: string;
      emailMessage: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { updateAccountJoinOfferSettingsAdminServer } = await import("./account-join-offers.server");
    return updateAccountJoinOfferSettingsAdminServer(data);
  });

export const sendAccountJoinOffersAdminFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      adminId: string;
      userIds: string[];
      discountPct?: number;
      validityDays?: number;
      customSubject?: string;
      customMessage?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const { sendAccountJoinOffersAdminServer } = await import("./account-join-offers.server");
    return sendAccountJoinOffersAdminServer(data);
  });
