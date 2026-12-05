/**
 * Shared paint servers for the piece set. Mounted once at the app root so
 * every piece (including the landing preview) can reference them.
 */
export function PieceDefs() {
  return (
    <svg className="piece-defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient
          id="neoPieceWhite"
          gradientUnits="userSpaceOnUse"
          x1="20"
          y1="4"
          x2="84"
          y2="98"
        >
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.3" stopColor="#fdfbf4" />
          <stop offset="0.6" stopColor="#f1ecdf" />
          <stop offset="0.85" stopColor="#d9d2c1" />
          <stop offset="1" stopColor="#c1baa7" />
        </linearGradient>
        <radialGradient id="neoPieceWhiteRound" cx="0.34" cy="0.22" r="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#f7f4ea" />
          <stop offset="0.85" stopColor="#ded8c9" />
          <stop offset="1" stopColor="#cdc6b5" />
        </radialGradient>
        <linearGradient
          id="neoPieceBlack"
          gradientUnits="userSpaceOnUse"
          x1="20"
          y1="4"
          x2="84"
          y2="98"
        >
          <stop offset="0" stopColor="#8d929b" />
          <stop offset="0.28" stopColor="#64686f" />
          <stop offset="0.65" stopColor="#41444a" />
          <stop offset="1" stopColor="#23252a" />
        </linearGradient>
        <radialGradient id="neoPieceBlackRound" cx="0.34" cy="0.2" r="0.9">
          <stop offset="0" stopColor="#8a8e96" />
          <stop offset="0.55" stopColor="#565a61" />
          <stop offset="1" stopColor="#2d3035" />
        </radialGradient>
      </defs>
    </svg>
  )
}
