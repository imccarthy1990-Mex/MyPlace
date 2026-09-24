// Carga los datos piloto (Punta Marqués) en Firestore. Uso: npm run seed
import { db } from "./_admin";
import { sembrarPiloto } from "../src/lib/seed/piloto";

sembrarPiloto(db).then(
  (r) => {
    console.log(`✅ Seed listo: ${r}.`);
    process.exit(0);
  },
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
