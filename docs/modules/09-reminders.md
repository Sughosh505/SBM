# Module 9: Reminders

`/profile/reminders` switches six reminders on and off and sets their times. In a browser it says that
they ring only in the Android app. What is chosen there counts on the phone too.

- **Planning**: every reminder of the next 30 days is an alarm of its own (`src/domain/reminders.ts`). A
  check-in reminder is left out once that check-in is done, and a weigh-in on a day that has one.
- **Keeping up**: `src/app/PhoneLink.tsx` plans again whenever the app comes back and whenever settings,
  check-ins or weights change. Only what differs from the alarms on the phone is touched. Signing out
  takes all of them away. A phone on which SBM is not opened for 30 days stops reminding.
- **Permission**: Android asks once after the first setup. After a no, the page says that reminders are
  blocked and opens the right settings page. It also asks to be left alone by battery saving, and says
  what else to check on a Samsung or OnePlus phone.
- **Try a reminder** sends one after five seconds.
- **Tapping** a reminder opens its screen, also when that starts the app.
- After a restart of the phone `RestoreReceiver.kt` sets the alarms again, without the ones long past.

The plugin hands the time of a waiting alarm back in Java's words, which JavaScript cannot read in every
time zone. So each alarm also carries its time as a number.

## Tests

`e2e/09-reminders.spec.ts`, 7 tests: switching and changing times, the alarms on the phone, a refused
permission, one given on the page, no exact alarms, tapping and the back gesture, and the largest text.
They run against a pretend phone (`e2e/phone.ts`) behind Capacitor's real bridge. Whether a real phone
rings on time can only be seen on one.
