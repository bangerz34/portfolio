const config = {
  "darkMode": "class",
  "theme": {
    "extend": {
      "colors": {
        "background": "#fcf8fb",
        "on-error-container": "#93000a",
        "on-secondary-container": "#626267",
        "primary-fixed-dim": "#abc7ff",
        "surface-container-highest": "#e4e2e4",
        "on-secondary": "#ffffff",
        "on-tertiary-fixed": "#341000",
        "on-surface-variant": "#414753",
        "on-secondary-fixed": "#1a1b1f",
        "secondary": "#5e5e63",
        "surface-variant": "#e4e2e4",
        "outline": "#717785",
        "on-background": "#1b1b1d",
        "on-primary": "#ffffff",
        "primary": "#0059b5",
        "surface-container": "#f0edef",
        "surface-container-lowest": "#ffffff",
        "on-error": "#ffffff",
        "on-primary-container": "#fcfbff",
        "tertiary": "#9b3f00",
        "surface": "#fcf8fb",
        "tertiary-fixed-dim": "#ffb693",
        "secondary-container": "#e0dfe4",
        "inverse-primary": "#abc7ff",
        "on-tertiary-container": "#fffaf9",
        "surface-tint": "#005cbb",
        "error-container": "#ffdad6",
        "inverse-on-surface": "#f3f0f2",
        "surface-container-high": "#eae7ea",
        "on-primary-fixed-variant": "#00458f",
        "on-secondary-fixed-variant": "#46464b",
        "secondary-fixed-dim": "#c7c6cb",
        "surface-dim": "#dcd9dc",
        "surface-bright": "#fcf8fb",
        "on-primary-fixed": "#001b3f",
        "on-tertiary-fixed-variant": "#7a3000",
        "primary-fixed": "#d7e2ff",
        "secondary-fixed": "#e3e2e7",
        "error": "#ba1a1a",
        "primary-container": "#0071e3",
        "on-tertiary": "#ffffff",
        "surface-container-low": "#f6f3f5",
        "outline-variant": "#c1c6d6",
        "tertiary-fixed": "#ffdbcb",
        "on-surface": "#1b1b1d",
        "tertiary-container": "#c25100",
        "inverse-surface": "#303032"
      },
      "borderRadius": {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      },
      "spacing": {
        "gutter-mobile": "1rem",
        "space-sm": "0.5rem",
        "space-lg": "1.5rem",
        "space-xl": "2.5rem",
        "gutter": "1.5rem",
        "space-3xl": "6rem",
        "margin-mobile": "1.25rem",
        "margin": "3rem",
        "space-md": "1rem",
        "space-xs": "0.25rem",
        "space-2xl": "4rem"
      },
      "fontFamily": {
        "display": [
          "Geist"
        ],
        "label-md": [
          "Geist"
        ],
        "stat-metric-mobile": [
          "Geist"
        ],
        "display-mobile": [
          "Geist"
        ],
        "headline-lg": [
          "Geist"
        ],
        "body-md": [
          "Geist"
        ],
        "headline-sm": [
          "Geist"
        ],
        "body-lg": [
          "Geist"
        ],
        "headline-md": [
          "Geist"
        ],
        "headline-lg-mobile": [
          "Geist"
        ],
        "stat-metric": [
          "Geist"
        ],
        "label-sm": [
          "Geist"
        ]
      },
      "fontSize": {
        "display": [
          "56px",
          {
            "lineHeight": "64px",
            "letterSpacing": "-0.03em",
            "fontWeight": "600"
          }
        ],
        "label-md": [
          "13px",
          {
            "lineHeight": "18px",
            "letterSpacing": "0.01em",
            "fontWeight": "500"
          }
        ],
        "stat-metric-mobile": [
          "36px",
          {
            "lineHeight": "40px",
            "letterSpacing": "-0.02em",
            "fontWeight": "600"
          }
        ],
        "display-mobile": [
          "36px",
          {
            "lineHeight": "42px",
            "letterSpacing": "-0.02em",
            "fontWeight": "600"
          }
        ],
        "headline-lg": [
          "40px",
          {
            "lineHeight": "48px",
            "letterSpacing": "-0.025em",
            "fontWeight": "600"
          }
        ],
        "body-md": [
          "15px",
          {
            "lineHeight": "24px",
            "letterSpacing": "0em",
            "fontWeight": "400"
          }
        ],
        "headline-sm": [
          "20px",
          {
            "lineHeight": "28px",
            "letterSpacing": "-0.01em",
            "fontWeight": "500"
          }
        ],
        "body-lg": [
          "18px",
          {
            "lineHeight": "28px",
            "letterSpacing": "-0.005em",
            "fontWeight": "400"
          }
        ],
        "headline-md": [
          "24px",
          {
            "lineHeight": "32px",
            "letterSpacing": "-0.015em",
            "fontWeight": "500"
          }
        ],
        "headline-lg-mobile": [
          "28px",
          {
            "lineHeight": "34px",
            "letterSpacing": "-0.02em",
            "fontWeight": "600"
          }
        ],
        "stat-metric": [
          "48px",
          {
            "lineHeight": "52px",
            "letterSpacing": "-0.03em",
            "fontWeight": "600"
          }
        ],
        "label-sm": [
          "11px",
          {
            "lineHeight": "16px",
            "letterSpacing": "0.04em",
            "fontWeight": "500"
          }
        ]
      }
    }
  },
  "content": [
    "./app/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./stitch*/**/*.html",
    "./supabase/migrations/20261208000100_case_study_updates.sql"
  ]
};

module.exports = config;
