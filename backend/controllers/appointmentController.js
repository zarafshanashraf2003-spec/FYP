const Appointment = require("../models/Appointment");
const User = require("../models/User");

const demoUserEmailsById = {
  "mock-user-1": "amna.javed@example.com",
  "mock-user-2": "abdul.rehman@example.com",
  "mock-user-3": "fatima.malik@example.com",
  "mock-user-4": "mohsin.riaz@example.com",
  "mock-user-5": "nadia.hassan@example.com",
  "mock-user-6": "tariq.mahmood@example.com",
  "mock-user-7": "ayesha.khan@example.com",
  "mock-user-8": "bilal.siddiqui@example.com",
  "mock-user-9": "doctor@example.com",
  "mock-user-10": "sara.malik@example.com",
  "mock-user-11": "nurse@example.com",
  "mock-user-12": "aliya.nurse@example.com",
  "mock-user-13": "admin@example.com",
};

const findUserByIdOrDemoId = async (id) => {
  if (!id) return null;
  if (/^[0-9a-fA-F]{24}$/.test(String(id))) {
    return User.findById(id);
  }
  const demoEmail = demoUserEmailsById[id];
  return demoEmail ? User.findOne({ email: demoEmail }) : null;
};

const userIdString = (id) => id?.toString?.() || String(id);

// Create appointment request (Patient sends)
exports.createAppointment = async (req, res) => {
  try {
    const { doctorId, reason, preferredDate, patientNote, providerType } = req.body;
    const patientId = req.user.userId || req.user.id;

    // Get patient details
    const patient = await findUserByIdOrDemoId(patientId);
    if (!patient) return res.status(404).json({ error: "Patient not found" });

    // Get doctor details
    const doctor = await findUserByIdOrDemoId(doctorId);
    if (!doctor) return res.status(404).json({ error: "Doctor not found" });

    // Create appointment
    const appointment = new Appointment({
      patientId: patient._id,
      patientName: patient.name,
      patientPhone: patient.phone,
      patientEmail: patient.email,
      doctorId: doctor._id,
      doctorName: doctor.name,
      specialization: doctor.specialization,
      hospital: doctor.hospital,
      providerType: providerType || "doctor",
      reason,
      preferredDate: preferredDate ? new Date(preferredDate) : null,
      patientNote,
    });

    await appointment.save();

    // Emit socket event to notify doctor
    const io = req.app.get("io");
    if (io) {
      io.to(`doctor_${doctor._id}`).emit("newAppointmentRequest", {
        appointmentId: appointment._id,
        patientName: patient.name,
        reason,
        createdAt: appointment.createdAt,
      });
    }

    res.status(201).json({ success: true, appointment });
  } catch (error) {
    console.error("Error creating appointment:", error);
    res.status(500).json({ error: error.message });
  }
};

// Get appointments for patient
exports.getPatientAppointments = async (req, res) => {
  try {
    const patientId = req.user.userId || req.user.id;
    const { status } = req.query;

    const query = { patientId };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate("doctorId", "name specialization hospital phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, appointments });
  } catch (error) {
    console.error("Error fetching patient appointments:", error);
    res.status(500).json({ error: error.message });
  }
};

// Get appointments for doctor
exports.getDoctorAppointments = async (req, res) => {
  try {
    const doctorId = req.user.userId || req.user.id;
    const { status } = req.query;

    const query = { doctorId, providerType: "doctor" };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate("patientId", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, appointments });
  } catch (error) {
    console.error("Error fetching doctor appointments:", error);
    res.status(500).json({ error: error.message });
  }
};

// Get appointments for nurse
exports.getNurseAppointments = async (req, res) => {
  try {
    const nurseId = req.user.userId || req.user.id;
    const { status } = req.query;

    const query = { doctorId: nurseId, providerType: "nurse" };
    if (status) query.status = status;

    const appointments = await Appointment.find(query)
      .populate("patientId", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, appointments });
  } catch (error) {
    console.error("Error fetching nurse appointments:", error);
    res.status(500).json({ error: error.message });
  }
};

// Confirm appointment (Doctor confirms and sets time)
exports.confirmAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { date, time, doctorNote } = req.body;
    const doctorId = req.user.userId || req.user.id;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ error: "Appointment not found" });
    if (appointment.doctorId.toString() !== userIdString(doctorId)) {
      return res.status(403).json({ error: "Not authorized to confirm this appointment" });
    }

    const dayName = new Date(date).toLocaleDateString("en-US", { weekday: "long" });
    appointment.status = "confirmed";
    appointment.confirmedAt = new Date();
    appointment.timeSlot = { date, day: dayName, time };
    if (doctorNote) appointment.doctorNote = doctorNote;

    await appointment.save();

    // Emit socket event to notify patient
    const io = req.app.get("io");
    if (io) {
      io.to(`patient_${appointment.patientId}`).emit("appointmentConfirmed", {
        appointmentId: appointment._id,
        doctorName: appointment.doctorName,
        timeSlot: appointment.timeSlot,
      });
    }

    res.json({ success: true, appointment });
  } catch (error) {
    console.error("Error confirming appointment:", error);
    res.status(500).json({ error: error.message });
  }
};

// Reject appointment (Doctor rejects)
exports.rejectAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const doctorId = req.user.userId || req.user.id;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ error: "Appointment not found" });
    if (appointment.doctorId.toString() !== userIdString(doctorId)) {
      return res.status(403).json({ error: "Not authorized to reject this appointment" });
    }

    appointment.status = "rejected";
    appointment.rejectedAt = new Date();
    await appointment.save();

    // Emit socket event to notify patient
    const io = req.app.get("io");
    if (io) {
      io.to(`patient_${appointment.patientId}`).emit("appointmentRejected", {
        appointmentId: appointment._id,
        doctorName: appointment.doctorName,
      });
    }

    res.json({ success: true, message: "Appointment rejected" });
  } catch (error) {
    console.error("Error rejecting appointment:", error);
    res.status(500).json({ error: error.message });
  }
};

// Cancel appointment (Patient or doctor cancels)
exports.cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.userId || req.user.id;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ error: "Appointment not found" });

    // Check authorization
    const isPatient = appointment.patientId.toString() === userIdString(userId);
    const isDoctor = appointment.doctorId.toString() === userIdString(userId);
    if (!isPatient && !isDoctor) {
      return res.status(403).json({ error: "Not authorized" });
    }

    appointment.status = "cancelled";
    appointment.cancelledAt = new Date();
    await appointment.save();

    // Emit socket events
    const io = req.app.get("io");
    if (io) {
      if (isPatient) {
        io.to(`doctor_${appointment.doctorId}`).emit("appointmentCancelled", {
          appointmentId: appointment._id,
          patientName: appointment.patientName,
        });
      } else {
        io.to(`patient_${appointment.patientId}`).emit("appointmentCancelled", {
          appointmentId: appointment._id,
          doctorName: appointment.doctorName,
        });
      }
    }

    res.json({ success: true, message: "Appointment cancelled" });
  } catch (error) {
    console.error("Error cancelling appointment:", error);
    res.status(500).json({ error: error.message });
  }
};

// Record payment
exports.recordPayment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { method, reference, amount, bank, proof } = req.body;
    const patientId = req.user.userId || req.user.id;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) return res.status(404).json({ error: "Appointment not found" });
    if (appointment.patientId.toString() !== userIdString(patientId)) {
      return res.status(403).json({ error: "Not authorized" });
    }

    appointment.paymentStatus = "paid";
    appointment.paymentMethod = method;
    appointment.paymentReference = reference;
    appointment.paymentAmount = amount;
    appointment.paymentBank = bank || null;
    appointment.paymentProof = proof || null;
    appointment.paidAt = new Date();

    await appointment.save();

    // Emit socket event to notify doctor
    const io = req.app.get("io");
    if (io) {
      io.to(`doctor_${appointment.doctorId}`).emit("appointmentPaymentReceived", {
        appointmentId: appointment._id,
        patientName: appointment.patientName,
        amount,
      });
    }

    res.json({ success: true, appointment });
  } catch (error) {
    console.error("Error recording payment:", error);
    res.status(500).json({ error: error.message });
  }
};

// Get single appointment
exports.getAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const appointment = await Appointment.findById(appointmentId)
      .populate("patientId", "name email phone")
      .populate("doctorId", "name specialization hospital phone");

    if (!appointment) return res.status(404).json({ error: "Appointment not found" });
    res.json({ success: true, appointment });
  } catch (error) {
    console.error("Error fetching appointment:", error);
    res.status(500).json({ error: error.message });
  }
};
