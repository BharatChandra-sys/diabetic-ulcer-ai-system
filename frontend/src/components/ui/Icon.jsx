export default function Icon({ name, fill = false, className = '' }) {
  return (
    <span aria-hidden="true" className={`icon ${fill ? 'icon-fill' : ''} ${className}`}>
      {name}
    </span>
  )
}
