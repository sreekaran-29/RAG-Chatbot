export function IconShadow({
  color = "#FF1F23",
  children,
  size = 5,
  shadowScales = [1.5, 2, 2.5],
  shadowOpacities = [0.06, 0.05, 0.04],
  hover = false,
}) {
  return (
    <div
      className={hover ? "icon-shadow-hover" : ""}
      style={{
        position: "relative",
        width: `${size}px`,
        height: `${size }px`,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {/* Shadow layers */}
      {shadowScales.map((scale, index) => (
        <div
          key={index}
          className={hover ? "icon-shadow-layer-hover" : "icon-shadow-layer"}
          style={{
            position: "absolute",
            borderRadius: "50%",
            backgroundColor: color,
            opacity: hover ? 0.18 : shadowOpacities[index],
            width: `${size * scale}px`,
            height: `${size * scale}px`,
            zIndex: 0,
            transition: "all 0.3s ease-out",
          }}
        />
      ))}

      {/* Icon container */}
      <div
        className={hover ? "icon-shadow-icon-hover" : "icon-shadow-icon"}
        style={{
          position: "relative",
          zIndex: 1,
          width: `${size}px`,
          height: `${size}px`,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function Trashcan({ height = 16, color = "#FF1F23" }) {
  const width = (14 / 16) * height;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 14 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5.00146 12.5C5.00146 12.7812 4.75146 13 4.50146 13C4.22021 13 4.00146 12.7812 4.00146 12.5V6C4.00146 5.75 4.22021 5.5 4.50146 5.5C4.75146 5.5 5.00146 5.75 5.00146 6V12.5ZM7.50146 12.5C7.50146 12.7812 7.25146 13 7.00146 13C6.72021 13 6.50146 12.7812 6.50146 12.5V6C6.50146 5.75 6.72021 5.5 7.00146 5.5C7.25146 5.5 7.50146 5.75 7.50146 6V12.5ZM10.0015 12.5C10.0015 12.7812 9.75146 13 9.50146 13C9.22021 13 9.00146 12.7812 9.00146 12.5V6C9.00146 5.75 9.22021 5.5 9.50146 5.5C9.75146 5.5 10.0015 5.75 10.0015 6V12.5ZM9.90771 0.78125L11.064 2.5H13.2515C13.6577 2.5 14.0015 2.8435 14.0015 3.25C14.0015 3.6875 13.6577 4 13.2515 4H13.0015V13.5C13.0015 14.9062 11.8765 16 10.5015 16H3.50146C2.09521 16 1.00146 14.9062 1.00146 13.5V4H0.751465C0.313965 4 0.00146484 3.6875 0.00146484 3.25C0.00146484 2.8435 0.313965 2.5 0.751465 2.5H2.90771L4.06396 0.78125C4.37646 0.3125 4.93896 0 5.53271 0H8.43896C9.03271 0 9.59521 0.3125 9.90771 0.78125ZM4.72021 2.5H9.25146L8.65771 1.625C8.62646 1.5625 8.53271 1.5 8.43896 1.5H5.53271C5.43896 1.5 5.34521 1.5625 5.31396 1.625L4.72021 2.5ZM2.50146 13.5C2.50146 14.0625 2.93896 14.5 3.50146 14.5H10.5015C11.0327 14.5 11.5015 14.0625 11.5015 13.5V4H2.50146V13.5Z"
        fill={color}
      />
    </svg>
  );
}