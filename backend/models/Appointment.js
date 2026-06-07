const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  patientName: { type: String, required: true },
  patientPhone: String,
  patientEmail: String,

  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctorName: { type: String, required: true },
  specialization: String,
  hospital: String,

  providerType: { type: String, enum: ["doctor", "nurse"], default: "doctor" },
  reason: { type: String, required: true },
  
  // Appointment details
  preferredDate: Date,
  timeSlot: {
    date: String,
    day: String,
    time: String,
  },
  
  // Status workflow
  status: {
    type: String,
    enum: ["pending", "confirmed", "rejected", "cancelled", "completed"],
    default: "pending",
  },
  
  // Payment
  paymentStatus: {
    type: String,
    enum: ["pending", "paid", "cancelled"],
    default: "pending",
  },
  paymentAmount: Number,
  paymentMethod: String,
  paymentReference: String,
  paymentBank: mongoose.Schema.Types.Mixed,
  paymentProof: mongoose.Schema.Types.Mixed,
  
  // Notes
  doctorNote: String,
  patientNote: String,
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  confirmedAt: Date,
  paidAt: Date,
  cancelledAt: Date,
  rejectedAt: Date,
});

appointmentSchema.index({ patientId: 1, status: 1 });
appointmentSchema.index({ doctorId: 1, status: 1 });
appointmentSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Appointment", appointmentSchema);
