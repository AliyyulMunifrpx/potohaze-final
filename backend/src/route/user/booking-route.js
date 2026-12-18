import express from "express";
import bookingController from "../../controller/user/booking-controller.js";
import bookingAdditionalCostController from "../../controller/user/booking-additional-cost-controller.js";
import bookingPaymentController from "../../controller/user/booking-payment-controller.js";
import bookingWorkflowController from "../../controller/user/booking-workflow-controller.js";
import bookingChecklistController from "../../controller/user/booking-checklist-controller.js";
import bookingTrackingController from "../../controller/user/booking-tracking-controller.js";
import bookingModalController from "../../controller/user/booking-modal-controller.js";
import chatRenderController from "../../controller/user/chat-render-controller.js";
import invoiceController from "../../controller/user/invoice-controller.js";
const bookingRouter = express.Router();

bookingRouter.post("/", bookingController.create);
bookingRouter.get("/", bookingController.list);
bookingRouter.get("/:id/modal", bookingModalController.list);
bookingRouter.post("/:id/modal", bookingModalController.add);
bookingRouter.post(
  "/:id/modal/apply-template",
  bookingModalController.applyTemplate,
);
bookingRouter.put("/:id/modal/order", bookingModalController.reorder);
bookingRouter.patch("/:id/modal/:itemId", bookingModalController.update);
bookingRouter.delete("/:id/modal/:itemId", bookingModalController.remove);
bookingRouter.get("/:id", bookingController.getById);
bookingRouter.patch("/:id", bookingController.update);
bookingRouter.delete("/:id", bookingController.remove);

bookingRouter.post(
  "/:id/additional-costs",
  bookingAdditionalCostController.add,
);
bookingRouter.patch(
  "/:id/additional-costs/:costId",
  bookingAdditionalCostController.update,
);
bookingRouter.delete(
  "/:id/additional-costs/:costId",
  bookingAdditionalCostController.remove,
);

bookingRouter.get("/:id/payments", bookingPaymentController.list);
bookingRouter.post("/:id/payments", bookingPaymentController.create);
bookingRouter.patch(
  "/:id/payments/:paymentId",
  bookingPaymentController.update,
);
bookingRouter.delete(
  "/:id/payments/:paymentId",
  bookingPaymentController.remove,
);
// taruh dekat route payments
bookingRouter.get("/:id/invoice", invoiceController.getForBooking); // revisi 16 (baru)
bookingRouter.get("/:id/payments/:paymentId/invoice", invoiceController.get); // kuitansi per pembayaran (dari fitur invoice sebelumnya)
bookingRouter.get(
  "/:id/chat-templates/:templateId/render",
  chatRenderController.render,
);
bookingRouter.get("/:id/workflows", bookingWorkflowController.list);
bookingRouter.patch(
  "/:id/workflows/:workflowBookingId",
  bookingWorkflowController.update,
);
bookingRouter.post("/:id/workflows", bookingWorkflowController.add);
bookingRouter.put("/:id/workflows/order", bookingWorkflowController.reorder);
bookingRouter.delete(
  "/:id/workflows/:workflowBookingId",
  bookingWorkflowController.remove,
);
bookingRouter.get("/:id/checklist", bookingChecklistController.list);
bookingRouter.post("/:id/checklist", bookingChecklistController.add);
bookingRouter.post(
  "/:id/checklist/apply-template",
  bookingChecklistController.applyTemplate,
);
bookingRouter.put("/:id/checklist/order", bookingChecklistController.reorder);
bookingRouter.patch(
  "/:id/checklist/:itemId",
  bookingChecklistController.update,
);
bookingRouter.delete(
  "/:id/checklist/:itemId",
  bookingChecklistController.remove,
);

bookingRouter.get("/:id/tracking", bookingTrackingController.get);
bookingRouter.put("/:id/tracking", bookingTrackingController.setEnabled);
bookingRouter.post(
  "/:id/tracking/regenerate",
  bookingTrackingController.regenerate,
);

export default bookingRouter;
