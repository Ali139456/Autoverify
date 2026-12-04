import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
readFileSync(join(root, ".env.local"), "utf8")
  .split(/\r?\n/)
  .forEach((line) => {
    if (!line || line.startsWith("#") || !line.includes("=")) return;
    const i = line.indexOf("=");
    const k = line.slice(0, i).trim();
    if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
  });

const plate = (process.argv[2] ?? "FVC37P").toUpperCase();
const state = (process.argv[3] ?? "NSW").toUpperCase();

const { lookupVehicle, getAutograbHealthPayload } = await import(
  "../src/lib/autograb.ts"
);

const health = await getAutograbHealthPayload();
const result = await lookupVehicle(plate, state);

console.log(
  JSON.stringify(
    {
      plate,
      state,
      autograb: {
        configured: health.configured,
        mode: health.mode,
        lastProbe: health.lastProbe,
      },
      vehicle: {
        make: result.vehicle.make,
        model: result.vehicle.model,
        year: result.vehicle.year,
        vin: result.vehicle.vin,
      },
      registration: {
        ppsrEncumbrance: result.registration.ppsrEncumbrance,
        writtenOff: result.registration.writtenOff,
        stolen: result.registration.stolen,
        expiryDate: result.registration.expiryDate,
        hasPpsrCertificateUrl: Boolean(
          result.registration.ppsrCertificateUrl?.trim(),
        ),
        ppsrCertificateHost: result.registration.ppsrCertificateUrl
          ? new URL(result.registration.ppsrCertificateUrl).hostname
          : null,
      },
      valuation: result.valuation,
    },
    null,
    2,
  ),
);