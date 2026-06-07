const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");
const appointmentController = require("../controllers/appointmentController");

// Create appointment request
router.post("/", authenticateToken, appointmentController.createAppointment);

// Get patient's appointments
router.get("/patient", authenticateToken, appointmentController.getPatientAppointments);

// Get doctor's appointments
router.get("/doctor", authenticateToken, appointmentController.getDoctorAppointments);

// Get nurse's appointments
router.get("/nurse", authenticateToken, appointmentController.getNurseAppointments);

// Get single appointment
router.get("/:appointmentId", authenticateToken, appointmentController.getAppointment);

// Confirm appointment (doctor)
router.put("/:appointmentId/confirm", authenticateToken, appointmentController.confirmAppointment);

// Reject appointment (doctor)
router.put("/:appointmentId/reject", authenticateToken, appointmentController.rejectAppointment);

// Cancel appointment
router.put("/:appointmentId/cancel", authenticateToken, appointmentController.cancelAppointment);

// Record payment
router.post("/:appointmentId/payment", authenticateToken, appointmentController.recordPayment);

module.exports = router;
