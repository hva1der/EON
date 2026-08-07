# EON

EON is a lightweight supplement for preparing after-settlement letters. It is designed for quick data entry, review of calculated values, and copying approved letter text.

## Development

Install dependencies and start the local application:

```sh
npm install
npm run dev
```

Run the automated checks with `npm test` and create a production build with `npm run build`.

## Future changes/updates

- The field-by-field **Checks** section is currently disabled. Its retained UI and supporting code should be removed unless the section is deliberately reimplemented.

## Known limitations

### Decimal income amounts in generated letters

The **Beregning** section rounds displayed values to whole kroner. It has not yet been decided how income amounts containing decimals should be written in the approved letter text. The generated-letter behavior should not be changed until the required wording and rounding rule have been confirmed.
