/** Logo for the generated favicon and Apple touch icon: a white "E" on the Contact button gradient. */
export function BrandMark({ size }: { size: number }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(123deg, #18011F 7%, #B600A8 37%, #7621B0 72%, #BE4C00 100%)",
        borderRadius: size * 0.22,
        color: "#FFFFFF",
        fontSize: size * 0.62,
        fontWeight: 900,
        lineHeight: 1,
      }}
    >
      E
    </div>
  );
}
