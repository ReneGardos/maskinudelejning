// Firmaoplysninger brugt på forsiden og i de juridiske sider.
// TESTDATA: firmanavn, CVR, adresse, telefon og e-mail er opdigtede, så siden kan afprøves.
// Før lancering: ret dem til de rigtige oplysninger, og sæt testMode til false.
// testMode viser en "Testside"-bjælke øverst og holder siden ude af Google.
// Står en værdi i [klammer], vises "Udkast"-beskeden på de juridiske sider.
export const company = {
  testMode: true,
  name: "Succes Maskinudlejning",
  legalName: "Succes Maskinudlejning Test ApS",
  cvr: "12345678",
  address: "Industrivej 12, 7400 Herning",
  phone: "+45 70 20 10 10",
  email: "hej@maskinudlejning.dk",
  hours: ["Man–fre: 07:00–16:00", "Lørdag: 08:00–12:00", "Søndag: Lukket"],
}

const isPlaceholder = (value: string) => /^\[.*\]$/.test(value.trim())

/** True, når juridisk navn og CVR er udfyldt, så siden kan bruges i drift. */
export const companyReady = !isPlaceholder(company.legalName) && !isPlaceholder(company.cvr)
