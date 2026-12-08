require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const DOCTORS_SEED = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 400,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Desai',
    specialization: 'Pediatrics',
    consultationFee: 350,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const existingDoctorsCount = await Doctor.countDocuments();
    if (existingDoctorsCount === 0) {
      await Doctor.insertMany(DOCTORS_SEED);
      console.log('Seeded 4 doctors (including 1 unavailable doctor).');
    } else {
      console.log(`Doctors collection already has ${existingDoctorsCount} records; skipping doctor insert.`);
    }

    const doctorEmail = 'doctor@medislot.in';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('Seeded doctor login account: doctor@medislot.in / Doctor@123 (role: doctor)');
    } else {
      console.log('Doctor login account already exists.');
    }

    const patientEmail = 'patient@medislot.in';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Diya Joshi',
        email: patientEmail,
        password: hashedPassword,
        phone: '9876501234',
        role: 'patient',
      });
      console.log('Seeded sample patient account: patient@medislot.in / Patient@123 (role: patient)');
    } else {
      console.log('Sample patient account already exists.');
    }

    await mongoose.connection.close();
    console.log('Database seeding complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
};

seedDatabase();
