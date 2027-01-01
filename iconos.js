// Símbolos de las capas de puntos. En capas.json se eligen con "icono". Cuadro de 24 x 24.
// Salud y Educación usan los íconos abiertos de Maki y Temaki (licencia CC0, los mismos que usa el editor de OpenStreetMap); el resto son dibujos propios.
// "fill" usa el blanco del símbolo; var(--color) es el color de la capa, para los calados.
const ICONOS = {
  bomberos: '<path d="M2.5 6.2h11M2.5 9h11M5 6.2V9M8 6.2V9M11 6.2V9" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M1.5 10.5h13V8H19l3.5 4.2v5.3h-21z" fill="#fff"/><path d="M16.3 9.7h2l2 2.6h-4z" fill="var(--color)"/><g fill="#fff" stroke="var(--color)" stroke-width="1.4"><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></g>',
  hospital: '<path d="M6 4h4v6h4V4h4v16h-4v-6h-4v6H6z" fill="#fff"/>',
  puerto: '<g fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.5V20M8 10.5h8M4 13.5c.4 4 3.6 6.5 8 6.5s7.6-2.5 8-6.5"/></g>',
  crece: '<path d="M12 3.5 20 12h-5v8.5H9V12H4z" fill="#fff"/>',
  baja: '<path d="M12 20.5 4 12h5V3.5h6V12h5z" fill="#fff"/>',
  permanece: '<path d="M4 7h16v3.6H4zM4 13.4h16V17H4z" fill="#fff"/>',
  atencion: '<path transform="scale(1.6)" d="M5.5,7C4.1193,7,3,5.8807,3,4.5l0,0v-2C3,2.2239,3.2239,2,3.5,2H4c0.2761,0,0.5-0.2239,0.5-0.5S4.2761,1,4,1H3.5&#xA;&#x9;C2.6716,1,2,1.6716,2,2.5v2c0.0013,1.1466,0.5658,2.2195,1.51,2.87l0,0C4.4131,8.1662,4.9514,9.297,5,10.5C5,12.433,6.567,14,8.5,14&#xA;&#x9;s3.5-1.567,3.5-3.5V9.93c1.0695-0.2761,1.7126-1.367,1.4365-2.4365C13.1603,6.424,12.0695,5.7809,11,6.057&#xA;&#x9;C9.9305,6.3332,9.2874,7.424,9.5635,8.4935C9.7454,9.198,10.2955,9.7481,11,9.93v0.57c0,1.3807-1.1193,2.5-2.5,2.5S6,11.8807,6,10.5&#xA;&#x9;c0.0511-1.2045,0.5932-2.3356,1.5-3.13l0,0C8.4404,6.7172,9.001,5.6448,9,4.5v-2C9,1.6716,8.3284,1,7.5,1H7&#xA;&#x9;C6.7239,1,6.5,1.2239,6.5,1.5S6.7239,2,7,2h0.5C7.7761,2,8,2.2239,8,2.5v2l0,0C8,5.8807,6.8807,7,5.5,7 M11.5,9&#xA;&#x9;c-0.5523,0-1-0.4477-1-1s0.4477-1,1-1s1,0.4477,1,1S12.0523,9,11.5,9z" fill="#fff"/>',
  salud_mental: '<path transform="scale(1.6)" d="m13.91 7.75001c-1.17 2.24999-4.30002 5.30999-6.07002 6.93999-.1903.1718-.4797.1718-.67 0-1.78-1.63-4.91-4.69-6.08-6.93999-2.57-4.95 3.91-8.250002 6.41-3.3 2.5-4.950002 8.98002-1.65 6.41002 3.3z" fill="#fff"/>',
  mayores: '<path transform="scale(1.6)" d="m11.8 12.5v-2.5c.7-.1 1.2-.7 1.2-1.5s-.7-1.5-1.5-1.5-1.5.7-1.5 1.5c0 .7.5 1.4 1.2 1.5v2.5h-4.2v-11.5h-5v11.5h-1v.5h13v-.5zm-5.8-2.5h-3v-1h3zm0-2h-3v-1h3zm0-2h-3v-1h3zm0-2h-3v-1h3z" fill="#fff"/>',
  discapacidad: '<path transform="scale(1.6)" d="M12,1.5C12,2.3284,11.3284,3,10.5,3S9,2.3284,9,1.5S9.6716,0,10.5,0S12,0.6716,12,1.5z M2.82,4.87l1.74-1.71l1.85,1.29&#xA;&#x9;L5.67,5.7c1.0747,0.3341,2.0207,0.9904,2.71,1.88l0.88-1.5c0.2295-0.4158,0.0785-0.939-0.3373-1.1685&#xA;&#x9;C8.9218,4.911,8.9209,4.9105,8.92,4.91L8.3,4.54L4.79,2.1C4.5927,1.9594,4.3231,1.9805,4.15,2.15l-2,2&#xA;&#x9;C1.9852,4.3716,2.0312,4.6848,2.2528,4.8496C2.4193,4.9735,2.645,4.9816,2.82,4.87z M8.13,10.94&#xA;&#x9;c-0.0143,1.2308-0.5794,2.3904-1.54,3.16c-0.7118,0.5804-1.6016,0.8982-2.52,0.9C1.8261,15,0.0055,13.1839,0,10.94&#xA;&#x9;c0.0023-0.9231,0.3238-1.8169,0.91-2.53c0.1868-0.232,0.398-0.4432,0.63-0.63c0.7131-0.5862,1.6069-0.9077,2.53-0.91&#xA;&#x9;C6.3139,6.8755,8.13,8.6961,8.13,10.94z M6,12.21C6.7679,11.2051,6.5758,9.7679,5.5709,9C4.7501,8.3727,3.6109,8.3727,2.79,9&#xA;&#x9;C2.5283,9.151,2.311,9.3683,2.16,9.63c-0.6923,1.0584-0.3956,2.4777,0.6628,3.17c0.7615,0.4981,1.7457,0.4981,2.5072,0&#xA;&#x9;C5.5805,12.6365,5.8061,12.4378,6,12.21z M14.2,13.21l-2.49-5C11.5906,7.9251,11.3088,7.7425,11,7.75H8.51&#xA;&#x9;c0.3293,0.4578,0.5856,0.9638,0.76,1.5h1.26l2.29,4.58c0.185,0.3728,0.6372,0.525,1.01,0.34c0.3728-0.185,0.525-0.6372,0.34-1.01&#xA;&#x9;L14.2,13.21z" fill="#fff"/>',
  especialidades: '<path transform="scale(1.6)" d="m11.2 6.1-3.7-5.1-3.7 5.1c-.5.7-.8 1.6-.8 2.5 0 2.4 2 4.4 4.5 4.4s4.5-2 4.5-4.4c0-.9-.3-1.8-.8-2.5zm-1.2 2.9h-2v2h-1v-2h-2v-1h2v-2h1v2h2z" fill="#fff"/>',
  zoonosis: '<path transform="scale(1.6)" d="M7.5,6c-2.5,0-3,2.28-3,3.47h0a6.149,6.149,0,0,0-1.7.89,2,2,0,0,0-.4,2.78,2.06,2.06,0,0,0,2.8.4,4,4,0,0,1,2.3-.69,4,4,0,0,1,2.3.69,2,2,0,0,0,2.8-.3,1.929,1.929,0,0,0-.226-2.72c-.024-.021-.049-.041-.074-.06l-.1-.1a8.992,8.992,0,0,0-1.7-.89h0C10.5,8.29,10,6,7.5,6ZM2.08,4.3a1.58,1.58,0,0,0-.76,2A1.52,1.52,0,0,0,2.93,7.7a1.58,1.58,0,0,0,.76-2A1.52,1.52,0,0,0,2.08,4.3Zm10.85,0a1.58,1.58,0,0,1,.76,2,1.52,1.52,0,0,1-1.61,1.4,1.58,1.58,0,0,1-.76-2A1.52,1.52,0,0,1,12.93,4.3Zm-7.85-3c-.68.09-1,.94-.76,1.87A1.77,1.77,0,0,0,5.93,4.7c.68-.09,1-.94.76-1.87A1.77,1.77,0,0,0,5.08,1.3Zm4.85,0c.68.09,1,.94.76,1.87A1.77,1.77,0,0,1,9.07,4.7c-.68-.08-1-.94-.76-1.87A1.769,1.769,0,0,1,9.93,1.3Z" fill="#fff"/>',
  inicial: '<path transform="scale(1.6)" d="M7.5 0C10.5 0 12.5 2.5 12.5 6C12.5 10 8 13 8 13C8 13 8.5 14 8.5 14.5C8.5 15 6.5 15 6.5 14.5C6.5 14 7 13 7 13C7 13 2.5 10 2.5 6C2.5 2.5 4.5 0 7.5 0zM7.5 1C4.5 1 3 4.5 3.5 6.5C4 4.5 5.5 2 7.5 1z" fill="#fff"/>',
  primaria: '<path transform="scale(1.6)" d="M5.542 3.647 3.106 3l.443-1.63a.505.505 0 0 1 .618-.352l1.46.392a.5.5 0 0 1 .355.613l-.44 1.624Zm-4.52 7.356a.496.496 0 0 1-.005-.276l1.819-6.726 2.435.647-1.819 6.726a.499.499 0 0 1-.143.237l-1.457 1.347a.152.152 0 0 1-.247-.066l-.583-1.889ZM10 5c-2.25 0-3-.75-3-3 2.25 0 3 .75 3 3Zm-1.4 7.984c-1.37.21-3.126-1.706-3.52-3.8L5.969 5.9c.399-.35.903-.533 1.419-.533a2.71 2.71 0 0 1 1.564.489.964.964 0 0 0 1.089-.01 2.438 2.438 0 0 1 1.46-.479c.77 0 1.643.489 2.05 1.201 1.536 2.696-1.194 6.709-3.144 6.417a.867.867 0 0 1-.255-.093 1.427 1.427 0 0 0-1.302 0 .866.866 0 0 1-.25.092Z" fill="#fff"/>',
  secundaria: '<path transform="scale(1.6)" d="M1.0819,9.9388C0.9871,9.867,1.0007,9.7479,1.0007,9.7479L1.5259,3.5c0,0,0.0082-0.0688,0.0388-0.104&#xA;&#x9;C1.584,3.374,1.6084,3.342,1.6544,3.3232C2.1826,3.1072,5.0537,1.5519,6.5,3c0.2397,0.2777,0.4999,0.6876,0.4999,1v5.2879&#xA;&#x9;c0,0,0.0062,0.1122-0.0953,0.1801c-0.0239,0.016-0.124,0.0616-0.242,0.0026c-2.2253-1.1134-4.711,0.1546-5.3381,0.4871&#xA;&#x9;C1.1987,10.0244,1.1006,9.9531,1.0819,9.9388z M13.6754,9.9577c-0.6271-0.3325-3.1128-1.6005-5.3381-0.4871&#xA;&#x9;c-0.118,0.059-0.2181,0.0134-0.242-0.0026C7.9939,9.4001,8.0001,9.2879,8.0001,9.2879V4c0-0.3124,0.2602-0.7223,0.4999-1&#xA;&#x9;c1.4463-1.4481,4.2991,0.1071,4.8273,0.3232c0.046,0.0188,0.0704,0.0508,0.0897,0.0728C13.4476,3.4312,13.4558,3.5,13.4558,3.5&#xA;&#x9;l0.5435,6.2479c0,0,0.0136,0.1191-0.0812,0.1909C13.8994,9.9531,13.8013,10.0244,13.6754,9.9577z M8.8647,12.6863&#xA;&#x9;c0.0352-0.0085,0.0964-0.0443,0.1179-0.0775c0.0236-0.0364,0.0378-0.0617,0.0423-0.1088c0.0495-0.9379,1.6245-1.8119,4.6477-0.0298&#xA;&#x9;c0.0775,0.0441,0.1666,0.0396,0.2425-0.0155C14.0014,12.392,14,12.2859,14,12.2859v-0.5542c0,0,0.0003-0.0764-0.0272-0.1184&#xA;&#x9;c-0.0205-0.0312-0.0476-0.0643-0.0926-0.0858c-2.0254-1.3145-4.5858-1.8972-5.8854-0.1592&#xA;&#x9;c-0.0181,0.0423-0.0353,0.0613-0.0728,0.0905C7.8654,11.5028,7.7964,11.5,7.7964,11.5H7.2109c0,0-0.069,0.0028-0.1256-0.0412&#xA;&#x9;c-0.0375-0.0292-0.0547-0.0482-0.0728-0.0905c-1.2996-1.738-3.86-1.1828-5.8854,0.1317c-0.045,0.0215-0.0721,0.0546-0.0926,0.0858&#xA;&#x9;c-0.0275,0.042-0.0272,0.1184-0.0272,0.1184v0.5542c0,0-0.0014,0.1061,0.0849,0.1688c0.0759,0.0551,0.165,0.0596,0.2425,0.0155&#xA;&#x9;c3.0232-1.7821,4.5982-0.8806,4.6477,0.0573c0.0045,0.0471,0.0187,0.0724,0.0423,0.1088c0.0215,0.0332,0.0827,0.069,0.1179,0.0775&#xA;&#x9;C6.8645,12.8656,7.9112,12.9363,8.8647,12.6863z" fill="#fff"/>',
  tecnica: '<path transform="scale(1.6)" d="M5.55 1.67C5.8 1.99 5.99 2.33 6.11 2.7C6.23 3.07 6.27 3.81 6.27 3.81C6.27 3.81 6.17 4.55 6.03 4.9C5.88 5.25 5.66 5.57 5.38 5.85C5.19 6.04 4.5 6.5 4 6.5C4 6.5 4 12 4 13.5C4 15 2 15 2 13.5C2 12.5 2 6.5 2 6.5C1.5 6.5 1.11 6 0.93 5.83C0.63 5.53 0.4 5.18 0.24 4.79C0.08 4.39 0 4 0 3.6C0 3.21 0.07 2.82 0.22 2.43C0.37 2.05 0.59 1.71 0.89 1.41C1.18 1.12 1.51 0.9 1.89 0.74C2.27 0.59 2.67 0.5 3.07 0.5L1.8 3.28L2.7 4.58L4.25 4.44zM15 0.5L13.5 0.5C13.5 1 13 1.5 12.5 1.5C12 1.5 11.08 1.5 10 1.5C8.5 1.5 7 3.55 7 5C8 4.05 8.39 4 10 4L10 13.5C10 15 12 15 12 13.5C12 12 12 4 12 4L12.5 4C13 4 13.5 4.5 13.5 5L15 5C15 5 15 0.5 15 0.5z" fill="#fff"/>',
  superior: '<path transform="scale(1.6)" d="M7.5,1L0,4.5l2,0.9v1.7C1.4,7.3,1,7.9,1,8.5s0.4,1.2,1,1.4V10l-0.9,2.1&#xA; C0.8,13,1,14,2.5,14s1.7-1,1.4-1.9L3,10c0.6-0.3,1-0.8,1-1.5S3.6,7.3,3,7.1V5.9L7.5,8L15,4.5L7.5,1z M11.9,7.5l-4.5,2L5,8.4v0.1&#xA; c0,0.7-0.3,1.3-0.8,1.8l0.6,1.4v0.1C4.9,12.2,5,12.6,4.9,13c0.7,0.3,1.5,0.5,2.5,0.5c3.3,0,4.5-2,4.5-3L11.9,7.5L11.9,7.5z" fill="#fff"/>',
  especial: '<path transform="scale(1.6)" d="M5 15C4 15 3.5 14.5 3 12C2.4 9 1.5 2.5 2.5 2.5C3 2.5 3.25 4 3.5 5C3.8 6.2 4 7 4 7C4 2 4 1 4.5 1C5.5 1 5.5 5 6 6.5C6.5 4 6 0 7 0C7 0 7 0 7 0C7 0 7 0 7 0C8 0 8 3.5 8 4.5C8 5.6 8 6.5 8 6.5C8 6.5 8 6.5 8 6.5C8.17 5.8 8.4 4.8 8.5 4C8.72 2.4 8.8 1 9.5 1C10.5 1 10 4 10 7.5C10 8.3 10.5 10 10.5 10C10.5 10 13.3 6.5 14 8C14.5 9 13 10.3 12 11.5C11.4 12.2 11 13 11 13C11 13 10 15 8.5 15C7 15 6 15 5 15z" fill="#fff"/>',
  formacion: '<path transform="scale(0.48)" d="M35.48 15.03c-0.25 0 -0.48 -0.17 -0.48 -0.41v-6.18c0 -0.24 -0.13 -0.44 -0.38 -0.44h-19.23c-0.25 0 -0.38 0.2 -0.38 0.44v6.18c0 0.24 -0.27 0.38 -0.52 0.38h-13.03c-0.25 0 -0.45 0.27 -0.45 0.51v6.87c0 0.24 0.2 0.62 0.45 0.62h20.99c0.25 0 0.56 -0.38 0.56 -0.62v-1.46c0 -0.24 0.09 -0.91 0.34 -0.91h3.32c0.25 0 0.34 0.67 0.34 0.91v1.47c0 0.24 0.32 0.62 0.56 0.62h20.99c0.25 0 0.45 -0.38 0.45 -0.62v-6.87c0 -0.24 -0.2 -0.51 -0.45 -0.51h-13.03l-0.03 0.03zm-17.39 -0.03c-0.25 0 -0.09 -0.13 -0.09 -0.38v-3.51c0 -0.24 -0.15 -0.11 0.09 -0.11h13.81c0.25 0 0.09 -0.13 0.09 0.11v3.51c0 0.24 0.16 0.38 -0.09 0.38h-13.81zm8.96 14.71c0 0.24 -0.15 0.29 -0.39 0.29h-3.32c-0.25 0 -0.34 0.11 -0.34 -0.13v-4.94c0 -0.24 -0.32 -0.93 -0.56 -0.93h-20.99c-0.25 0 -0.45 0.69 -0.45 0.93v14.63c0 0.24 0.2 0.44 0.45 0.44h47.1c0.25 0 0.45 -0.2 0.45 -0.44v-14.63c0 -0.24 -0.2 -0.93 -0.45 -0.93h-20.99c-0.25 0 -0.56 0.69 -0.56 0.93v4.94l0.06 -0.15z" fill="#fff"/>',
  arte: '<path transform="scale(1.6)" d="m10.71 3-2.86-2.849996c-.1945-.1960996-.511-.1973996-.7071-.0029-.001.001-.0019.0019-.0029.0029l-2.85 2.849996h-2.79c-.2761 0-.5.2239-.5.5v9c0 .2761.2239.5.5.5h12c.2761 0 .5-.2239.5-.5v-9c0-.2761-.2239-.5-.5-.5zm-3.21-1.79 1.79 1.79h-3.58zm5.5 10.79h-11v-8h11zm-8-5c-.5523 0-1-.4477-1-1s.4477-1 1-1 1 .4477 1 1-.4477 1-1 1zm7 4h-7.5l1.5-3 1.25 2.5 2.25-4.5z" fill="#fff"/>',
  deporte: '<path transform="scale(1.6)" d="M5,3C4.4477,3,4,2.5523,4,2s0.4477-1,1-1s1,0.4477,1,1S5.5523,3,5,3z M12.5,10H10L9,7L8,5.25L9,5l2.3,1l0,0&#xA;&#x9;c0.2761,0.1105,0.5895-0.0239,0.7-0.3S11.9761,5.1105,11.7,5l0,0L9,4H7L5,5L4,6H2.5C2.2239,6,2,6.2239,2,6.5S2.2239,7,2.5,7H5l1-1&#xA;&#x9;l1,2l-2,2v3.5C5,13.7761,5.2239,14,5.5,14S6,13.7761,6,13.5v-3.11L8,9l1,2h3.5c0.2761,0,0.5-0.2239,0.5-0.5S12.7761,10,12.5,10z" fill="#fff"/>',
  complementaria: '<path transform="scale(1.6)" d="m3.00002 1.15c.2091-.8016 1.0284-1.2819 1.83-1.0729s1.2819 1.0284 1.0729 1.83c-.2003.7681-.9643 1.2471-1.7429 1.0929-.8126-.161-1.3409-.9502-1.18-1.7629.0058-.0292.0125-.0583.02-.0871zm10.99998 11.17c.1032.5426-.2531 1.066-.7956 1.1692-.0015.0003-.0029.0006-.0044.0008-.4252.086-.8574-.1119-1.07-.49l-1.68-3.37-1.44998.29-.22.08h-.06v2.15l.62-.15h.14c.2871.0054.5155.2425.5101.5297-.0039.2064-.1295.391-.3201.4703l-5 1c-.0563.0095-.1137.0095-.17 0-.2872 0-.52-.2328-.52-.52 0-.2099.1262-.3993.32-.48l4.15-.83v-2.17l-3.22.58c-.164.0423-.336.0423-.5 0-.3394-.0867-.6088-.3446-.71-.68h-.02l-1-4.07c-.0312-.1416-.0312-.2884 0-.43.0936-.387.4078-.6815.8-.75l4.7-.52v-4.13h.22v4.1h.06l.22-.02.4-.08h.21c.2673.0643.43258.3323.37.6-.0439.235-.251.4041-.49.4l-.49.08h-.22-.06v2.86h.06l.22-.06 1.80998-.36c.4275-.0352.8299.2062 1 .6l2 3.94c.077.0758.1411.1636.19.26zm-5.49998-7.19-2.5.27.74 2.94 1.76-.34z" fill="#fff"/>',
  adultos: '<path d="M9.8 4h4.4L20 20h-4.3l-1-3.1H9.3l-1 3.1H4zM12 8.3l-1.7 5.4h3.4z" fill="#fff"/>',
  vacunas: '<g fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"><path d="m15.5 3.5 5 5M18 6l-3 3M3.5 20.5l4-4"/><path d="m11.5 5.5 7 7M13 7l-6.5 6.5v4h4L17 11M9.5 10.5l2 2"/></g>'
};
const dibujoIcono = nombre => ICONOS[nombre] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre]}</svg>` : '';
// Tamaño del círculo según el zoom. Los íconos con dibujo aparecen desde el zoom 8; las flechas de los ríos, siempre.
const TAMANOS = {6:10, 7:12, 8:17, 9:20, 10:24, 11:28};
function ajustarMarcas() {
  const z = Math.round(map.getZoom()), t = TAMANOS[Math.min(11, Math.max(6, z))], caja = map.getContainer();
  caja.style.setProperty('--marca', t + 'px'); caja.style.setProperty('--marca-rio', Math.max(14, t - 1) + 'px');
  caja.classList.toggle('sin-iconos', z < 8);
}
map.on('zoomend', ajustarMarcas); ajustarMarcas();
// Con varias capas encendidas, los íconos que se pisan se corren apenas, hasta un ancho de ícono, para que se vean todos.
// El lugar real no cambia: al acercar el mapa, cada uno vuelve a su punto.
const marcas = new Set();
let separacion = 0;
function separarMarcas() {
  const z = map.getZoom(), t = parseFloat(map.getContainer().style.getPropertyValue('--marca')), tope = t, celda = t;
  const lista = [...marcas].map((m, i) => { const p = map.project(m.getLatLng(), z); return {m, x0:p.x, y0:p.y, x:p.x, y:p.y, i}; });
  for (let vuelta = 0; z >= 8 && vuelta < 14; vuelta++) {
    const grilla = new Map(); let choques = 0;
    lista.forEach(a => { const k = Math.floor(a.x / celda) + ',' + Math.floor(a.y / celda); grilla.has(k) ? grilla.get(k).push(a) : grilla.set(k, [a]); });
    lista.forEach(a => {
      const cx = Math.floor(a.x / celda), cy = Math.floor(a.y / celda);
      for (let u = cx - 1; u <= cx + 1; u++) for (let v = cy - 1; v <= cy + 1; v++) (grilla.get(u + ',' + v) || []).forEach(b => {
        if (b.i <= a.i) return;
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= t) return;
        if (d < 0.5) { const g = (a.i * 2.4 + b.i) % 6.283; dx = Math.cos(g); dy = Math.sin(g); d = 1; } // mismo lugar: dirección fija
        const e = (t - d) / 2 / d; a.x -= dx * e; a.y -= dy * e; b.x += dx * e; b.y += dy * e; choques++;
      });
    });
    lista.forEach(a => { const dx = a.x - a.x0, dy = a.y - a.y0, d = Math.hypot(dx, dy); if (d > tope) { a.x = a.x0 + dx * tope / d; a.y = a.y0 + dy * tope / d; } });
    if (!choques) break;
  }
  lista.forEach(a => { const s = a.m.getElement()?.firstChild; if (s) { s.style.left = (a.x - a.x0).toFixed(1) + 'px'; s.style.top = (a.y - a.y0).toFixed(1) + 'px'; } });
}
const pedirSeparacion = () => { clearTimeout(separacion); separacion = setTimeout(separarMarcas, 30); };
map.on('zoomend', pedirSeparacion);
function marca(lugar, color, icono, clase = '', orden = 0) {
  const m = L.marker(lugar, {pane:'puntos', keyboard:false, zIndexOffset:orden, icon: L.divIcon({className:'ancla', iconSize:[0, 0], html:`<span class="marca-punto ${clase}" style="--color:${/^#[0-9a-f]{3,8}$/i.test(color) ? color : '#1f3464'}">${dibujoIcono(icono)}</span>`})});
  m.on('add', () => { marcas.add(m); pedirSeparacion(); }).on('remove', () => { marcas.delete(m); pedirSeparacion(); });
  return m;
}
// Capa de puntos. Si en pantalla hay pocos, cada uno es un símbolo con su ficha; si hay muchos, se dibujan como puntos chicos, para que el mapa no se trabe.
const MAXIMO = 350;
map.createPane('lejos').style.cssText += 'z-index:445;pointer-events:none';
const lienzoLejos = L.canvas({pane:'lejos'});
function capaPuntos(c, datos) {
  const puntos = datos.features.map(f => ({lugar:L.latLng(f.geometry.coordinates[1], f.geometry.coordinates[0]), p:f.properties, m:null}));
  const grupo = L.layerGroup(), cerca = L.layerGroup(), lejos = L.layerGroup();
  const actualizar = () => {
    const zona = map.getBounds().pad(0.1), vistos = puntos.length > MAXIMO ? puntos.filter(q => zona.contains(q.lugar)) : puntos;
    const conSimbolo = vistos.length <= MAXIMO;
    if (conSimbolo) {
      const quedan = new Set(vistos);
      puntos.forEach(q => { if (q.m && !quedan.has(q)) cerca.removeLayer(q.m); });
      vistos.forEach(q => { q.m ||= marca(q.lugar, c.color, c.icono).bindTooltip(rotuloPunto(c, q.p)); cerca.addLayer(q.m); });
    } else {
      if (!lejos.getLayers().length) puntos.forEach(q => lejos.addLayer(L.circleMarker(q.lugar, {renderer:lienzoLejos, interactive:false, radius:3.2, color:'#fff', weight:0.7, fillColor:c.color, fillOpacity:0.95})));
    }
    grupo[conSimbolo ? 'addLayer' : 'removeLayer'](cerca); grupo[conSimbolo ? 'removeLayer' : 'addLayer'](lejos);
    c.lejos = !conSimbolo; avisoZoom();
  };
  grupo.on('add', () => { actualizar(); map.on('moveend', actualizar); }).on('remove', () => { map.off('moveend', actualizar); c.lejos = false; avisoZoom(); });
  return grupo;
}
// Aviso sobre el mapa mientras alguna capa encendida se ve solo como puntos.
const cartelZoom = L.control({position:'topright'});
cartelZoom.onAdd = () => { const d = L.DomUtil.create('div', 'cartel-zoom'); d.textContent = 'Acercá el mapa para ver los símbolos y sus datos'; return d; };
function avisoZoom() { const hace = [...activas].some(c => c.lejos); if (hace && !cartelZoom._map) cartelZoom.addTo(map); else if (!hace && cartelZoom._map) cartelZoom.remove(); }
map.on('layeradd layerremove', () => { clearTimeout(avisoZoom.t); avisoZoom.t = setTimeout(avisoZoom, 50); });
