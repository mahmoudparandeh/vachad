/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  safelist: [
    {
      pattern: /md:tablet/,
    },
    {
      pattern: /lg:desktop/,
    },
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1361fd',
        danger: '#FF4D4F',
        success: '#5EB81A',
        warning: '#ffae00',
        natural: '#fafafa',
        b_natural: '#f0f0f0',
        t_natural: '#BFBFBF',
        'light-gray': '#EFF1F4',
        'oslo-gray': '#8C8C8C',
      },
      boxShadow: {
        lg: '0px 16px 40px 0px #0000000F', // Override shadow-lg
        xl: '0px 24px 50px 0px #0000000F', // Override shadow-xl
        '2xl': '0px 32px 50px 0px #0000000F', // Override shadow-2xl
      },
    },
  },
  plugins: [],
};
