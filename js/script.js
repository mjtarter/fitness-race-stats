/* Accordion */
document.querySelector(".accordion").addEventListener("click", function (event) {
  // Check if the clicked element or any of its ancestors have the class 'accordion-header'
  const accordionToggleTrigger = event.target.classList.contains("accordion-header") || event.target.closest(".accordion-header");
  if (accordionToggleTrigger) {
    const accordionHeader = event.target.closest(".accordion-header");
    const accordionHeaderId = accordionHeader ? accordionHeader.id : null;
    const accordionInnerId = `accordion-inner-${accordionHeaderId.split("-").pop()}`;

    const accordionInner = document.getElementById(accordionInnerId);
    if (accordionInner) {
      accordionInner.classList.toggle("d-none");

      // Find all <i> elements within the clicked .toggle element and toggle 'd-none' class
      const icons = accordionHeader.querySelectorAll("i");
      icons.forEach((icon) => {
        icon.classList.toggle("d-none");
      });

      // Optionally, toggle a class to indicate the active state
      accordionHeader.classList.toggle("active-toggle");
    }
  }
});
