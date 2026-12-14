const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

/** A number whose digits roll to their new values. Screen readers get plain text. */
export function Figure({ value }: { value: string }) {
  return (
    <span className="figure">
      <span className="visually-hidden">{value}</span>
      <span aria-hidden="true">
        {/* Keyed from the right, so the decimals stay put when a digit is added in front. */}
        {[...value].map((character, index) =>
          /\d/.test(character) ? (
            <span className="digit" key={value.length - index}>
              <span style={{ transform: `translateY(${Number(character) * -10}%)` }}>
                {DIGITS.map((digit) => (
                  <span key={digit}>{digit}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={value.length - index}>{character}</span>
          ),
        )}
      </span>
    </span>
  )
}
