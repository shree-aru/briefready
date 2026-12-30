export function Logo() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 46 46"
      fill="none"
      aria-hidden="true"
    >
      <g transform="rotate(-7 23 23)">
        <path
          d="M4 12Q4 5 12 5H34Q42 5 42 13V29Q42 36 34 36H22L11 43L12 36Q4 36 4 28Z"
          fill="#16161D"
        />
        <path
          d="M12 14h9v9l-6 5h-3l4-6h-4zm13 0h9v9l-6 5h-3l4-6h-4z"
          fill="#c8f560"
        />
      </g>
    </svg>
  );
}
export function Marker() {
  return (
    <svg className="marker" viewBox="0 0 161 157" aria-hidden="true">
      <g
        transform="rotate(37 80 78)"
        stroke="#16161D"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          d="M66 19Q66 12 73 12H97Q103 12 103 19V103L96 112H72L66 103Z"
          fill="#c8f560"
        />
        <path d="M97 16V98L94 103H101V17Z" fill="#97cc32" stroke="none" />
        <path d="M66 25H103M66 98H103M74 33V88" fill="none" />
        <path d="M73 105H96V120H73Z" fill="#16161D" />
        <path d="M76 121H92V132L76 143Z" fill="#c8f560" />
        <path d="M76 143L92 132" strokeWidth="5" />
        <path d="M71 18H94" stroke="white" />
      </g>
      <path
        d="M54 26L44 11M70 22L68 4M39 39L25 32"
        stroke="#16161D"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Bubbles() {
  return (
    <svg className="bubbles" viewBox="0 0 158 142" aria-hidden="true">
      <g
        stroke="#16161D"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g transform="rotate(-12 60 62)">
          <path
            d="M15 37Q15 22 35 22H89Q106 22 106 38V69Q106 84 88 84H54L29 101L32 83Q15 81 15 67Z"
            fill="#cdb9ff"
          />
          <path d="M34 43H84M34 58H68" strokeWidth="4" />
        </g>
        <g transform="rotate(10 106 93)">
          <path
            d="M61 76Q61 63 76 63H130Q144 63 144 76V105Q144 117 129 117L132 133L109 117H77Q61 117 61 104Z"
            fill="#ffb86b"
          />
          {[83, 102, 121].map((x) => (
            <circle key={x} cx={x} cy="90" r="2.7" fill="#16161D" />
          ))}
        </g>
        <path d="M127 45L140 39M121 32L128 20" />
      </g>
    </svg>
  );
}
export function Swash() {
  return (
    <svg
      className="swash"
      viewBox="0 0 330 40"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M3 19Q151 -2 324 8L321 13L329 14L326 30Q181 20 4 39L6 34L1 33L4 25L0 24Z"
        fill="#c8f560"
      />
    </svg>
  );
}
