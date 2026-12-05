export function CoachAvatar({ className }: { className?: string }) {
  return (
    <img
      className={`coach-avatar ${className ?? ''}`}
      src={`${import.meta.env.BASE_URL}coach.jpg`}
      alt=""
      width={96}
      height={96}
      draggable={false}
    />
  )
}
