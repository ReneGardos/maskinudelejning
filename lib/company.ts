// Firmaoplysninger brugt på forsiden og i de juridiske sider.
// UDFYLD før lancering: ret værdierne i klammer til jeres rigtige oplysninger.
// Så længe en værdi står i [klammer], vises "Udkast"-beskeden på de juridiske sider,
// og firmanavn/CVR skjules i sidefoden.
export const company = {
  name: "Maskinudlejning",
  legalName: "[Firmanavn ApS]",
  cvr: "[CVR-nummer]",
  address: "Industrivej 12, 7400 Herning",
  phone: "+45 70 20 10 10",
  email: "hej@maskinudlejning.dk",
  hours: ["Man–fre: 07:00–16:00", "Lørdag: 08:00–12:00", "Søndag: Lukket"],
}

const isPlaceholder = (value: string) => /^\[.*\]$/.test(value.trim())

/** True, når juridisk navn og CVR er udfyldt, så siden kan bruges i drift. */
export const companyReady = !isPlaceholder(company.legalName) && !isPlaceholder(company.cvr)
