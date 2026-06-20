# 🌍 EcoTrack: Low-Carbon Footprint & Eco-Efficiency Dashboard

EcoTrack is an interactive dashboard designed to help individuals monitor, understand, and reduce their personal daily greenhouse gas (CO₂) emissions. By logging daily activities, users can see the immediate climate impact of their normal life choices and receive personalized tips to cultivate eco-friendly, carbon-efficient lifestyles.

---

## 🤔 How EcoTrack Helps People

Many people want to combat climate change but lack concrete clarity on which of their daily habits produce the most greenhouse gases. EcoTrack helps by:
*   **Visualizing the Invisible**: Automatically converts abstract metrics (like driving kilometers, electricity usage, or diet choices) into physical kilograms of carbon dioxide ($kg \text{ CO}_2$).
*   **Pinpointing Carbon Bottlenecks**: Identifies which areas of a person's life (Transport, Food, or Utilities) contribute most heavily to their total carbon output.
*   **Encouraging Healthier Habits**: Offers actionable, custom-calculated tips to help users systematically shift to walking, cycling, plant-based diets, and lower energy usage.
*   **Tracking Personal Progress**: Offers a historical rolling view of the last seven days to inspire consistent habits and sustainable lifestyle improvements.

---

## ✨ Key Features

*   **⚡ Interactive Daily Carbon Logger**
    *   **Transport**: Log travel distance for high-emissions private vehicles (Car) and low-emissions public transit (Metro/Bus).
    *   **Diet**: Log individual meals based on carbon impact (Meat meals vs. low-impact Vegetarian options).
    *   **Utilities**: Log energy usage, including electricity grid depletion (kWh) and domestic LPG cylinder refills.
*   **📊 Dynamic Charts & Instant Analytics**
    *   **7-Day Rolling Emissions Bar Chart**: A color-coded visualization that warns users if they cross critical environmental thresholds (🟢 Low, 🟠 Moderate, 🔴 High).
    *   **Proportional Sector Breakdowns**: High-contrast Pie Charts showcasing the percentage breakdown of Transport, Food, and Energy.
    *   **Consolidated Metrics Pane**: Displays historical carbon totals, daily footprint averages, and a comparison comparison against normal regional baseline levels.
*   **💡 Intelligent Ecological Advice Engine**
    *   Analyses logged patterns to isolate the active user's top-emitting sector.
    *   Dynamically assembles tailored and realistic greenhouse saving tips to minimize waste.
*   **🔒 Secured Multi-User Profiles**
    *   Integrates authorization models to let multiple users keep separate, secure, and private environmental logs.

---

## 🏗️ System Architecture & Data Flow

Below is the clean flow of how data is captured, calculated, synchronized, and translated into interactive visual graphics:

```text
                               ┌────────────────────────────────┐
                               │     CLIENT USER INTERFACE      │
                               │      (React Dashboard)         │
                               └────────────────┬───────────────┘
                                                │
                                    User inputs daily activity
                                                │
                                                ▼
                               ┌────────────────────────────────┐
                               │    CARBON CALCULATOR SYSTEM    │
                               │  Converts activities to CO₂    │
                               └────────────────┬───────────────┘
                                                │
                       ┌────────────────────────┼────────────────────────┐
                       ▼                        ▼                        ▼
               [ TRANSPORT KM ]           [ DIETARY MEALS ]      [ UTILITY RESOURCES ]
                 • Car: 0.21 kg             • Meat: 3.30 kg        • Electricity: 0.82 kg
                 • Metro: 0.04 kg           • Veg: 1.10 kg         • LPG: 12.70 kg
                       │                        │                        │
                       └────────────────────────┼────────────────────────┘
                                                │
                                                ▼
                               ┌────────────────────────────────┐
                               │    SECURE USER STATE SYNC      │
                               │   (Mappable to Firebase ID)    │
                               └────────────────┬───────────────┘
                                                │
                                        Updates local state
                                                │
                                                ▼
                               ┌────────────────────────────────┐
                               │    REACTIVE DATA RE-ROUTING    │
                               │  Recomputes charts and advice  │
                               └────────────────┬───────────────┘
                                                │
            ┌───────────────────────────────────┼───────────────────────────────────┐
            ▼                                   ▼                                   ▼
┌───────────────────────┐           ┌───────────────────────┐           ┌───────────────────────┐
│     RECHARTS PLOTS    │           │    SUMMARY METRICS    │           │    ALGORITMIC TIPS    │
│  - 7-Day Bar Graph    │           │  - Overall total sum  │           │  - Isolates heaviest  │
│  - Proportional Pie   │           │  - Daily average      │           │    emitting sector    │
└───────────────────────┘           └───────────────────────┘           └───────────────────────┘
```

---

## 🛠️ Tech Stack

EcoTrack is built using high-performance, modular modern web technologies:

*   **React 19 & TypeScript 5**: Powers a structured, modular component-driven interface with strict type-safety guarantees.
*   **Vite v6**: Serves as the lightweight, rapid-bundling build tool ensuring lightning-fast client-side hot modules.
*   **Tailwind CSS v4**: Provides the clean layout framework, supporting a dark minimalist interface, flexible responsive layout grids, and touch-target padding blocks.
*   **Firebase SDK**: Manages user authentication and secure local states.
*   **Recharts**: Powers the dynamic SVG-based data visualizations, rendering highly interactive tooltips and crisp carbon bar charts.
*   **Motion**: Handles high-performance, smooth layout transitions and entry-animations for items and dashboard graphs.
*   **Lucide React**: Supplies clean, uniform vector line icons for all system actions and categories.
