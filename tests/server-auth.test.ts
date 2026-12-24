import { after, afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { executeMysqlQuery, getBlockedSelectColumns } from "../src/lib/mysql-api.server";
import { serverUpdatePassword } from "../src/lib/mysql-auth.server";
import { __setServerAuthDepsForTesting } from "../src/lib/server-auth.server";
import type { MysqlUser } from "../src/lib/mysql-auth.server";
import {
  activateFreePremiumCouponServer,
  createAdminPremiumCouponServer,
  deleteCourseEnrollmentServer,
  deleteInternshipApplicationServer,
  deleteStudentAccountServer,
  getAdminCoursesServer,
  getAdminPremiumCouponsServer,
  getAdminPremiumPaymentsServer,
  getAdminStudentsServer,
  resendStudentDocumentEmailServer,
  syncApplicationsEmailStatusServer,
  toggleCoursePublishServer,
  updateAdminPremiumPaymentServer,
} from "../src/lib/admin-service.server";
import {
  deleteAdminStudentKitServer,
  getAdminStudentKitsServer,
  getStudentKitsDataServer,
  saveAdminStudentKitServer,
  unlockStudentKitServer,
  updateAdminStudentKitsGlobalPolicyServer,
  uploadStudentKitAssetServer,
} from "../src/lib/student-kit-service.server";
import {
  adminGenerateDocumentServer,
  adminReviewRequestServer,
  getAdminAdvancedDocsDataServer,
  getDocumentDataByIdServer,
  getStudentAdvancedDocsDataServer,
  getStudentLorDocServer,
  saveStudentEvaluationServer,
  studentRequestDocumentServer,
  submitCertificateLinkedInPostAndClaimLorServer,
} from "../src/lib/advanced-docs-service.server";
import {
  backfillCompletedCertificatesServer,
  getSmtpConfigServer,
  saveSmtpConfigServer,
  testSmtpConnectionServer,
} from "../src/lib/email-service.server";
import { getStudentJoinOfferStatusServer } from "../src/lib/account-join-offers.server";
import { getEarnLearnDashboardServer } from "../src/lib/earn-learn.server";
import {
  claimFreeCertificate,
  claimFreeCouponCertificate,
  submitPaymentProofLogic,
  syncApplicationTaskStatus,
} from "../src/lib/fee-service.server";

function makeUser(id: string, email: string, role = "user"): MysqlUser {
  return {
    id,
    email,
    user_metadata: { full_name: "Test User" },
    app_metadata: { provider: "email", role },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

const studentA = makeUser("student-a", "studenta@example.com", "user");

const adminInvocations: Array<{ name: string; run: () => Promise<any> }> = [
  { name: "deleteInternshipApplicationServer", run: () => deleteInternshipApplicationServer("app-1") },
  { name: "deleteCourseEnrollmentServer", run: () => deleteCourseEnrollmentServer("enr-1") },
  { name: "deleteStudentAccountServer", run: () => deleteStudentAccountServer("student-b") },
  { name: "getAdminStudentsServer", run: () => getAdminStudentsServer() },
  { name: "getAdminCoursesServer", run: () => getAdminCoursesServer() },
  { name: "toggleCoursePublishServer", run: () => toggleCoursePublishServer({ courseId: "c-1", isPublished: true }) },
  { name: "syncApplicationsEmailStatusServer", run: () => syncApplicationsEmailStatusServer() },
  {
    name: "resendStudentDocumentEmailServer",
    run: () => resendStudentDocumentEmailServer({ applicationId: "app-1", documentType: "offer_letter" }),
  },
  { name: "getAdminPremiumPaymentsServer", run: () => getAdminPremiumPaymentsServer() },
  {
    name: "updateAdminPremiumPaymentServer",
    run: () => updateAdminPremiumPaymentServer({ applicationId: "app-1", status: "free" }),
  },
  { name: "getAdminPremiumCouponsServer", run: () => getAdminPremiumCouponsServer() },
  {
    name: "createAdminPremiumCouponServer",
    run: () =>
      createAdminPremiumCouponServer({
        adminId: "spoofed-admin-id",
        code: "FREE100",
        discountType: "free",
        discountValue: 100,
      }),
  },
  { name: "getAdminStudentKitsServer", run: () => getAdminStudentKitsServer() },
  {
    name: "saveAdminStudentKitServer",
    run: () => saveAdminStudentKitServer({ title: "Kit", pdf_url: "/kit.pdf", price: 20 }),
  },
  {
    name: "updateAdminStudentKitsGlobalPolicyServer",
    run: () => updateAdminStudentKitsGlobalPolicyServer({ freeForStandard: true }),
  },
  { name: "deleteAdminStudentKitServer", run: () => deleteAdminStudentKitServer("kit-1") },
  {
    name: "uploadStudentKitAssetServer",
    run: () => uploadStudentKitAssetServer({ filename: "a.pdf", base64Data: "AAAA", type: "pdf" }),
  },
  { name: "getAdminAdvancedDocsDataServer", run: () => getAdminAdvancedDocsDataServer() },
  {
    name: "saveStudentEvaluationServer",
    run: () =>
      saveStudentEvaluationServer({
        applicationId: "app-1",
        isHighPerformer: true,
        codeQuality: 10,
        technicalSkills: 10,
        problemSolving: 10,
        teamwork: 10,
        projectPerformance: 10,
        finalRating: "Excellent",
        mentorRemarks: "Great",
        evaluatedBy: "spoofed@admin.com",
      }),
  },
  {
    name: "adminGenerateDocumentServer",
    run: () => adminGenerateDocumentServer({ applicationId: "app-1", documentType: "lor" }),
  },
  {
    name: "adminReviewRequestServer",
    run: () => adminReviewRequestServer({ requestId: "req-1", status: "approved" }),
  },
  { name: "getSmtpConfigServer", run: () => getSmtpConfigServer() },
  {
    name: "saveSmtpConfigServer",
    run: () => saveSmtpConfigServer({ host: "smtp.gmail.com", port: 465, user: "a@b.com" }),
  },
  { name: "testSmtpConnectionServer", run: () => testSmtpConnectionServer({ testEmail: "a@b.com" }) },
  { name: "backfillCompletedCertificatesServer", run: () => backfillCompletedCertificatesServer() },
];

describe("Server Function Authorization & IDOR Enforcement", () => {
  after(async () => {
    try {
      const { getDbPool } = await import("../src/lib/db.server");
      await getDbPool().end();
    } catch {
      // ignore
    }
  });

  afterEach(() => {
    __setServerAuthDepsForTesting(null);
  });

  it("rejects unauthenticated requests (no session) for every admin function", async () => {
    __setServerAuthDepsForTesting({
      getSessionUser: async () => null,
      query: async () => ({ rows: [{ is_admin: 0 }] }),
    });

    for (const fn of adminInvocations) {
      await assert.rejects(fn.run, /Unauthorized/i, `${fn.name} must reject unauthenticated callers`);
    }
  });

  it("rejects non-admin student sessions for every admin function (even with spoofed client adminId)", async () => {
    __setServerAuthDepsForTesting({
      getSessionUser: async () => studentA,
      query: async () => ({ rows: [{ is_admin: 0 }] }),
    });

    for (const fn of adminInvocations) {
      await assert.rejects(fn.run, /Forbidden/i, `${fn.name} must reject student sessions`);
    }
  });

  it("rejects unauthenticated requests on student-scoped server functions", async () => {
    __setServerAuthDepsForTesting({
      getSessionUser: async () => null,
      query: async () => ({ rows: [] }),
    });

    const unauthStudentCalls: Array<{ name: string; run: () => Promise<any> }> = [
      { name: "getStudentAdvancedDocsDataServer", run: () => getStudentAdvancedDocsDataServer("app-b", "student-b") },
      { name: "studentRequestDocumentServer", run: () => studentRequestDocumentServer("app-b", "student-b", "lor") },
      { name: "getDocumentDataByIdServer", run: () => getDocumentDataByIdServer("DOC-1") },
      { name: "getStudentLorDocServer", run: () => getStudentLorDocServer("app-b") },
      {
        name: "submitCertificateLinkedInPostAndClaimLorServer",
        run: () =>
          submitCertificateLinkedInPostAndClaimLorServer({
            applicationId: "app-b",
            userId: "student-b",
            linkedinUrl: "https://linkedin.com/in/test",
          }),
      },
      { name: "getStudentKitsDataServer", run: () => getStudentKitsDataServer("app-b", "student-b") },
      { name: "unlockStudentKitServer", run: () => unlockStudentKitServer({ kitId: "k-1", applicationId: "app-b", userId: "student-b" }) },
      { name: "activateFreePremiumCouponServer", run: () => activateFreePremiumCouponServer({ applicationId: "app-b", couponCode: "FREE", userId: "student-b" }) },
      { name: "getStudentJoinOfferStatusServer", run: () => getStudentJoinOfferStatusServer("student-b") },
      { name: "getEarnLearnDashboardServer", run: () => getEarnLearnDashboardServer("student-b") },
      {
        name: "submitPaymentProofLogic",
        run: () => submitPaymentProofLogic({ userId: "student-b", applicationId: "app-b", paymentType: "certificate", utrNumber: "12345678" }),
      },
      { name: "claimFreeCouponCertificate", run: () => claimFreeCouponCertificate({ userId: "student-b", applicationId: "app-b", couponCode: "FREE" }) },
      { name: "claimFreeCertificate", run: () => claimFreeCertificate({ userId: "student-b", applicationId: "app-b" }) },
      { name: "syncApplicationTaskStatus", run: () => syncApplicationTaskStatus("app-b") },
    ];

    for (const fn of unauthStudentCalls) {
      await assert.rejects(fn.run, /Unauthorized/i, `${fn.name} must reject unauthenticated callers`);
    }
  });

  it("prevents Student A from accessing Student B's documents or applications (IDOR)", async () => {
    __setServerAuthDepsForTesting({
      getSessionUser: async () => studentA,
      query: async (sql: string) => {
        if (sql.includes("FROM public.applications")) {
          return { rows: [{ id: "app-b", user_id: "student-b", email: "studentb@example.com" }] };
        }
        return { rows: [{ is_admin: 0 }] };
      },
    });

    await assert.rejects(
      () => getStudentAdvancedDocsDataServer("app-b", "student-b"),
      /Forbidden/i,
      "Student A must not read Student B's advanced docs"
    );
    await assert.rejects(
      () => studentRequestDocumentServer("app-b", "student-b", "lor"),
      /Forbidden/i,
      "Student A must not request docs for Student B's application"
    );
    await assert.rejects(
      () => getStudentLorDocServer("app-b"),
      /Forbidden/i,
      "Student A must not read Student B's LOR"
    );
    await assert.rejects(
      () =>
        submitCertificateLinkedInPostAndClaimLorServer({
          applicationId: "app-b",
          userId: "student-b",
          linkedinUrl: "https://linkedin.com/posts/123",
        }),
      /Forbidden/i,
      "Student A must not claim LOR for Student B's application"
    );
    await assert.rejects(
      () => getStudentKitsDataServer("app-b", "student-b"),
      /Forbidden/i,
      "Student A must not query Student B's student kits via applicationId"
    );
    await assert.rejects(
      () => unlockStudentKitServer({ kitId: "kit-1", applicationId: "app-b", userId: "student-b" }),
      /Forbidden/i,
      "Student A must not unlock Student B's kit via applicationId"
    );
    await assert.rejects(
      () => activateFreePremiumCouponServer({ applicationId: "app-b", couponCode: "FREE", userId: "student-b" }),
      /Forbidden/i,
      "Student A must not activate coupon on Student B's application"
    );
    await assert.rejects(
      () => syncApplicationTaskStatus("app-b"),
      /Forbidden/i,
      "Student A must not sync Student B's application"
    );
  });

  it("blocks direct student inserts/updates into enrollments and quiz_attempts via /api/data", async () => {
    const enrRes = await executeMysqlQuery(
      { action: "insert", table: "enrollments", values: { course_id: "course-paid", amount_paid: 0 } },
      studentA
    );
    assert.match(enrRes.error?.message || "", /Forbidden/i);

    const quizRes = await executeMysqlQuery(
      { action: "insert", table: "quiz_attempts", values: { course_id: "course-paid", percentage: 100, passed: 1 } },
      studentA
    );
    assert.match(quizRes.error?.message || "", /Forbidden/i);

    const lpRes = await executeMysqlQuery(
      { action: "upsert", table: "lesson_progress", values: { enrollment_id: "enr-1", topic_id: "t-1", is_completed: true } },
      studentA
    );
    assert.match(lpRes.error?.message || "", /Forbidden/i);
  });

  it("blocks public reads of coupons and social_promotions, strips correct_index for non-staff, and blocks student writes to sensitive tables", async () => {
    // 1. Public read blocked for coupons & social_promotions
    for (const tbl of ["coupons", "social_promotions"]) {
      const pubRes = await executeMysqlQuery({ action: "select", table: tbl }, null);
      assert.match(pubRes.error?.message || "", /Unauthorized/i, `${tbl} must not be publicly readable`);
    }

    // 2. correct_index blocked for non-staff on quiz question tables
    assert.equal(getBlockedSelectColumns("course_quiz_questions", false).has("correct_index"), true);
    assert.equal(getBlockedSelectColumns("topic_quiz_questions", false).has("correct_index"), true);
    assert.equal(getBlockedSelectColumns("course_quiz_questions", true).has("correct_index"), false);

    // 3. Student writes blocked on achievements, leaderboard, payments, cashfree_orders, coupon_redemptions
    for (const tbl of ["achievements", "leaderboard", "payments", "cashfree_orders", "coupon_redemptions"]) {
      const mutRes = await executeMysqlQuery(
        { action: "insert", table: tbl, values: { id: "x" } },
        studentA
      );
      assert.match(mutRes.error?.message || "", /Forbidden/i, `${tbl} must block student writes`);
    }
  });

  it("rejects serverUpdatePassword when currentPassword is missing", async () => {
    const res = await serverUpdatePassword("user-a", "", "NewStrongPass123!");
    assert.equal(res.success, false);
    assert.match(res.error || "", /Current password is required/i);
  });
});
