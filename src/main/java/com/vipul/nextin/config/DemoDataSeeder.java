package com.vipul.nextin.config;

import com.vipul.nextin.entity.Clinic;
import com.vipul.nextin.entity.Doctor;
import com.vipul.nextin.repository.ClinicRepository;
import com.vipul.nextin.repository.DoctorRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

// For the public demo only (APP_DEMO_DATA=true): on an empty database, creates two clinics with
// doctors of different specialities, so visitors can try booking and the AI assistant right away.
// Never runs when any clinic already exists, so it cannot touch real data.
@Component
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final ClinicRepository clinicRepository;
    private final DoctorRepository doctorRepository;
    private final boolean enabled;

    public DemoDataSeeder(ClinicRepository clinicRepository, DoctorRepository doctorRepository,
                          @Value("${app.demo-data:false}") boolean enabled) {
        this.clinicRepository = clinicRepository;
        this.doctorRepository = doctorRepository;
        this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled || clinicRepository.count() > 0) {
            return;
        }
        Clinic cityCare = clinicRepository.save(
                new Clinic("City Care Clinic", "Paonta Sahib", "Main Bazaar, near Bus Stand", "9876543210"));
        doctorRepository.save(new Doctor(cityCare, "Dr. Anjali Sharma", "General Physician", 10));
        doctorRepository.save(new Doctor(cityCare, "Dr. Harpreet Kaur", "Orthopaedics (bones, joints)", 12));
        doctorRepository.save(new Doctor(cityCare, "Dr. Rohan Mehta", "Paediatrics (children)", 10));
        doctorRepository.save(new Doctor(cityCare, "Dr. Simran Gill", "Dermatology (skin)", 8));

        Clinic lifeline = clinicRepository.save(
                new Clinic("Lifeline OPD", "Dehradun", "Rajpur Road", "9876501234"));
        doctorRepository.save(new Doctor(lifeline, "Dr. Vikram Rao", "ENT (ear, nose, throat)", 10));
        doctorRepository.save(new Doctor(lifeline, "Dr. Neha Joshi", "Gynaecology (women's health)", 15));
        doctorRepository.save(new Doctor(lifeline, "Dr. Arjun Bisht", "General Physician", 10));

        log.info("Demo data created: 2 clinics, 7 doctors");
    }
}
