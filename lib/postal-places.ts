// Postnumre omkring Herning med omtrentlig placering af byen (bredde, længde).
// Bruges til at anslå køreafstand. Mangler et postnummer, bliver kunden bedt om at ringe.
const RAW = `7400 Herning 56.136 8.973;7430 Ikast 56.138 9.158;7441 Bording 56.155 9.265;7442 Engesvang 56.171 9.351;7451 Sunds 56.205 9.012;7470 Karup 56.307 9.168;7480 Vildbjerg 56.198 8.767;7490 Aulum 56.264 8.792;7500 Holstebro 56.36 8.616;7540 Haderup 56.389 8.984;7550 Sørvad 56.263 8.654;7560 Hjerm 56.441 8.637;7570 Vemb 56.345 8.341;7600 Struer 56.493 8.589;7620 Lemvig 56.548 8.31;7650 Bøvlingbjerg 56.437 8.199;7660 Bækmarksbro 56.41 8.31;7800 Skive 56.565 9.027;7830 Vinderup 56.482 8.78;7840 Højslev 56.545 9.14;7850 Stoholm 56.485 9.146;7860 Spøttrup 56.64 8.79;7870 Roslev 56.7 8.98;7900 Nykøbing_M 56.795 8.86
6900 Skjern 55.946 8.492;6880 Tarm 55.907 8.522;6893 Hemmet 55.85 8.38;6920 Videbæk 56.089 8.63;6933 Kibæk 56.033 8.857;6940 Lem_St. 56.027 8.39;6950 Ringkøbing 56.09 8.244;6960 Hvide_Sande 56 8.128;6971 Spjald 56.112 8.516;6973 Ørnhøj 56.199 8.565;6980 Tim 56.19 8.3;6990 Ulfborg 56.267 8.317
7100 Vejle 55.709 9.536;7160 Tørring 55.855 9.488;7171 Uldum 55.855 9.59;7173 Vonge 55.86 9.41;7183 Randbøl 55.7 9.26;7190 Billund 55.731 9.115;7200 Grindsted 55.757 8.931;7250 Hejnsvig 55.69 8.99;7260 Sønder_Omme 55.838 8.898;7270 Stakroge 55.89 8.86;7280 Sønder_Felding 55.945 8.787;7300 Jelling 55.755 9.426;7321 Gadbjerg 55.768 9.32;7323 Give 55.845 9.238;7330 Brande 55.943 9.127;7361 Ejstrupholm 55.988 9.281;7362 Hampen 56.016 9.368;7000 Fredericia 55.566 9.753;6000 Kolding 55.49 9.472;6800 Varde 55.621 8.481;6823 Ansager 55.704 8.752;6870 Ølgod 55.808 8.618
8600 Silkeborg 56.17 9.545;8620 Kjellerup 56.285 9.435;8632 Lemming 56.24 9.53;8641 Sorring 56.18 9.78;8643 Ans_By 56.305 9.595;8653 Them 56.095 9.545;8654 Bryrup 56.02 9.51;8660 Skanderborg 56.039 9.927;8670 Låsby 56.155 9.815;8680 Ry 56.09 9.765;8700 Horsens 55.861 9.85;8721 Daugård 55.73 9.71;8722 Hedensted 55.77 9.701;8732 Hovedgård 55.955 9.96;8740 Brædstrup 55.971 9.611;8751 Gedved 55.93 9.85;8752 Østbirk 55.964 9.75;8762 Flemming 55.89 9.66;8763 Rask_Mølle 55.875 9.62;8765 Klovborg 55.94 9.5;8766 Nørre_Snede 55.961 9.401
8800 Viborg 56.453 9.402;8830 Tjele 56.5 9.6;8831 Løgstrup 56.51 9.35;8832 Skals 56.555 9.41;8840 Rødkærsbro 56.35 9.5;8850 Bjerringbro 56.378 9.657;8860 Ulstrup 56.39 9.79;8870 Langå 56.39 9.895;8881 Thorsø 56.3 9.8;8882 Fårvang 56.262 9.72;8883 Gjern 56.23 9.745;8900 Randers 56.46 10.036;8920 Randers_NV 56.47 10;8940 Randers_SV 56.44 10.01;8370 Hadsten 56.328 10.05;8382 Hinnerup 56.266 10.06;8450 Hammel 56.258 9.862;8462 Harlev 56.145 9.995;8464 Galten 56.155 9.9;8471 Sabro 56.213 10.03;8472 Sporup 56.22 9.88
8000 Aarhus_C 56.157 10.21;8200 Aarhus_N 56.185 10.19;8210 Aarhus_V 56.17 10.16;8220 Brabrand 56.155 10.1;8230 Åbyhøj 56.153 10.16;8240 Risskov 56.19 10.23;8250 Egå 56.21 10.27;8260 Viby_J 56.13 10.16;8270 Højbjerg 56.11 10.2;8300 Odder 55.975 10.15;8310 Tranbjerg 56.09 10.13;8320 Mårslet 56.07 10.16;8330 Beder 56.06 10.21;8340 Malling 56.04 10.2;8355 Solbjerg 56.04 10.08;8361 Hasselager 56.1 10.09;8362 Hørning 56.085 10.037;8380 Trige 56.25 10.15;8381 Tilst 56.19 10.11;8520 Lystrup 56.23 10.24`

export type Place = { name: string; km: number; minutes: number }

/** Afstande, vi har slået op, i stedet for at anslå dem. Herning er et gennemsnit inden for byen. */
const KNOWN: Record<string, [number, number]> = { "7400": [5, 10], "7430": [12, 15], "8600": [38, 32] }

const rad = (degrees: number) => (degrees * Math.PI) / 180
function straightLine(aLat: number, aLon: number, bLat: number, bLon: number) {
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLon - aLon) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

const PLACES = new Map<string, Place>()
for (const entry of RAW.split(/[;\n]/)) {
  const [code, name, lat, lon] = entry.trim().split(" ")
  // Vejen er typisk ca. 15 % længere end luftlinjen. Med trailer regner vi med ca. 75 km/t undervejs plus 6 minutter i by.
  const km = KNOWN[code]?.[0] ?? Math.max(5, Math.round(straightLine(56.136, 8.973, Number(lat), Number(lon)) * 1.15))
  PLACES.set(code, { name: name.replace(/_/g, " "), km, minutes: KNOWN[code]?.[1] ?? Math.round(6 + km * 0.8) })
}

/** Omtrentlig køreafstand og køretid fra Herning til et postnummer. */
export const findPlace = (postalCode: string) => PLACES.get(postalCode.trim()) ?? null
export const allPlaces = () => Array.from(PLACES, ([code, place]) => ({ code, ...place })).sort((a, b) => a.km - b.km)
