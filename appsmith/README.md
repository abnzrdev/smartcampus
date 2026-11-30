# Appsmith — Smart Campus Room 304

Live application: https://abnzr.appsmith.com/app/my-first-application/page1-6b08106a7923b5dd7966d7ee?environment=production

The JavaScript object in this directory is the application logic transcribed from the implementation, with equivalent formatting. It is not a native Appsmith project export.

## Widget bindings

- Input1: duration in minutes (number input).
- DatePicker1: requested date and time.
- Switch1: closed/blocked status.
- Button1 label: Check Availability.
- Button1 onClick: `{{storeValue("availabilityResult", JSObject1.checkAvailability(), false)}}`
- Text2 Text: `{{appsmith.store.availabilityResult || "Select a time and check availability."}}`

The schedule consists of two fictional intervals for tomorrow, 10:00–11:30 and 14:00–15:00. The checker does not reserve rooms or change booking data.
