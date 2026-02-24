const db = require("../config/db");

async function seed() {
  try {
    const universities = [
      { Name: "University of Cape Town", Location: "Cape Town", ContactInfo: "contact@uct.ac.za", ApplicationDeadline: "2025-11-30", RequiresApplicationFee: 1, ApplicationFeeAmount: 150.00 },
      { Name: "University of Pretoria", Location: "Pretoria", ContactInfo: "contact@up.ac.za", ApplicationDeadline: "2025-12-15", RequiresApplicationFee: 0, ApplicationFeeAmount: 0 },
      { Name: "Stellenbosch University", Location: "Stellenbosch", ContactInfo: "contact@sun.ac.za", ApplicationDeadline: "2025-11-30", RequiresApplicationFee: 1, ApplicationFeeAmount: 120.00 },
      { Name: "University of Johannesburg", Location: "Johannesburg", ContactInfo: "contact@uj.ac.za", ApplicationDeadline: "2025-12-05", RequiresApplicationFee: 0, ApplicationFeeAmount: 0 },
      { Name: "North-West University", Location: "Potchefstroom", ContactInfo: "contact@nwu.ac.za", ApplicationDeadline: "2025-11-28", RequiresApplicationFee: 1, ApplicationFeeAmount: 100.00 },
      { Name: "University of the Witwatersrand", Location: "Johannesburg", ContactInfo: "contact@wits.ac.za", ApplicationDeadline: "2025-12-10", RequiresApplicationFee: 1, ApplicationFeeAmount: 140.00 },
      { Name: "Nelson Mandela University", Location: "Port Elizabeth", ContactInfo: "contact@mandela.ac.za", ApplicationDeadline: "2025-12-12", RequiresApplicationFee: 0, ApplicationFeeAmount: 0 },
      { Name: "University of KwaZulu-Natal", Location: "Durban", ContactInfo: "contact@ukzn.ac.za", ApplicationDeadline: "2025-11-29", RequiresApplicationFee: 1, ApplicationFeeAmount: 130.00 },
      { Name: "Rhodes University", Location: "Grahamstown", ContactInfo: "contact@ru.ac.za", ApplicationDeadline: "2025-12-02", RequiresApplicationFee: 0, ApplicationFeeAmount: 0 },
      { Name: "University of Fort Hare", Location: "Alice", ContactInfo: "contact@ufh.ac.za", ApplicationDeadline: "2025-12-08", RequiresApplicationFee: 1, ApplicationFeeAmount: 110.00 },
    ];

    // Insert universities
    for (const uni of universities) {
      await db.query(
        `INSERT INTO UNIVERSITY 
        (Name, Location, ContactInfo, ApplicationDeadline, RequiresApplicationFee, ApplicationFeeAmount)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [uni.Name, uni.Location, uni.ContactInfo, uni.ApplicationDeadline, uni.RequiresApplicationFee, uni.ApplicationFeeAmount]
      );
    }

    console.log("Universities seeded successfully.");

    const courseTypes = ["Higher Certificate", "Diploma", "Degree"];
    const courseNames = ["Computer Science", "Engineering", "Law", "Medicine", "Business", "Education", "Psychology", "Accounting", "Biotechnology", "Graphic Design"];

    for (let uniId = 1; uniId <= universities.length; uniId++) {
      for (let i = 0; i < courseNames.length; i++) {
        const type = courseTypes[i % courseTypes.length];
        const name = `${courseNames[i]} (${type})`;

        const minRequirements = type === "Higher Certificate" ? "Mathematics:50,English:50" :
                                type === "Diploma" ? "Mathematics:60,English:60" :
                                "Mathematics:70,English:65";

        await db.query(
          `INSERT INTO COURSE (UniversityID, Name, MinRequirements) VALUES (?, ?, ?)`,
          [uniId, name, minRequirements]
        );
      }
    }

    console.log("Courses seeded successfully.");
    process.exit(0);

  } catch (err) {
    console.error("Seeding error:", err);
    process.exit(1);
  }
}

seed();
