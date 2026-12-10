// Généré par art/prompts/fenetres.mjs : fenêtre d'illustration de chaque cadre, en % du cadre.
export const FRAMES: Record<
    string,
    {
        win: { left: number; top: number; width: number; height: number } | null;
        socket?: { x: number; y: number; d: number } | null;
        text?:
            | ({ top: number; bottom: number; left?: number; right?: number } & {
                  name?: { top: number; bottom: number; left?: number; right?: number };
              })
            | null;
        ratio: number;
    }
> = {
    cadre_h_creature: {
        win: {
            left: 16.4,
            top: 15.4,
            width: 67.1,
            height: 32.6,
        },
        socket: {
            x: 50.5,
            y: 14.9,
            d: 0.3,
        },
        text: {
            top: 60,
            bottom: 83.1,
            name: {
                top: 50.8,
                bottom: 56.7,
            },
        },
        ratio: 0.75,
    },
    cadre_h_creature_rare: {
        win: {
            left: 16.3,
            top: 15.4,
            width: 67.2,
            height: 32.7,
        },
        socket: {
            x: 25.9,
            y: 11.1,
            d: 0.3,
        },
        text: {
            top: 60,
            bottom: 81.7,
            name: {
                top: 50.9,
                bottom: 56.8,
            },
        },
        ratio: 0.75,
    },
    cadre_h_creature_leg: {
        win: {
            left: 18.8,
            top: 15.7,
            width: 62.8,
            height: 32.3,
        },
        socket: {
            x: 22.9,
            y: 11.3,
            d: 0.1,
        },
        text: {
            top: 60,
            bottom: 81,
            name: {
                top: 50.8,
                bottom: 56.7,
            },
        },
        ratio: 0.75,
    },
    cadre_h_sort: {
        win: {
            left: 18.8,
            top: 14.3,
            width: 62.8,
            height: 36.4,
        },
        socket: null,
        text: {
            top: 61,
            bottom: 85.7,
            name: {
                top: 52.9,
                bottom: 58.8,
            },
        },
        ratio: 0.75,
    },
    cadre_h_sort_rare: {
        win: {
            left: 18.8,
            top: 14.7,
            width: 62.5,
            height: 35.9,
        },
        socket: null,
        text: {
            top: 61,
            bottom: 81.8,
            name: {
                top: 53,
                bottom: 58.8,
            },
        },
        ratio: 0.75,
    },
    cadre_h_sort_leg: {
        win: {
            left: 19.7,
            top: 17,
            width: 61.3,
            height: 33.5,
        },
        socket: null,
        text: {
            top: 60.9,
            bottom: 79.1,
            name: {
                top: 52.9,
                bottom: 58.6,
            },
        },
        ratio: 0.75,
    },
    cadre_o_creature: {
        win: {
            left: 20.6,
            top: 16.6,
            width: 59.4,
            height: 31.6,
        },
        socket: {
            x: 49.6,
            y: 15.8,
            d: 0.7,
        },
        text: {
            top: 60,
            bottom: 79.8,
            name: {
                top: 51.1,
                bottom: 56.7,
            },
        },
        ratio: 0.75,
    },
    cadre_o_creature_rare: {
        win: {
            left: 20.3,
            top: 16.4,
            width: 59.4,
            height: 31.8,
        },
        socket: {
            x: 45.6,
            y: 15.1,
            d: 1.3,
        },
        text: {
            top: 60,
            bottom: 80.5,
            name: {
                top: 51.1,
                bottom: 56.6,
            },
        },
        ratio: 0.75,
    },
    cadre_o_creature_leg: {
        win: {
            left: 19.9,
            top: 16,
            width: 60.4,
            height: 34.6,
        },
        socket: {
            x: 50.1,
            y: 14,
            d: 3.2,
        },
        text: {
            top: 60.9,
            bottom: 73.9,
            name: {
                top: 53.2,
                bottom: 59,
            },
        },
        ratio: 0.75,
    },
    cadre_o_sort: {
        win: {
            left: 21.4,
            top: 17.3,
            width: 57.1,
            height: 32,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 78.4,
            name: {
                top: 52.2,
                bottom: 57.9,
            },
        },
        ratio: 0.75,
    },
    cadre_o_sort_rare: {
        win: {
            left: 21.7,
            top: 17.2,
            width: 56.9,
            height: 32.3,
        },
        socket: null,
        text: {
            top: 60.5,
            bottom: 79.4,
            name: {
                top: 52.3,
                bottom: 58,
            },
        },
        ratio: 0.75,
    },
    cadre_o_sort_leg: {
        win: {
            left: 23.8,
            top: 18.1,
            width: 52.6,
            height: 31.3,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 77.9,
            name: {
                top: 52.4,
                bottom: 57.9,
            },
        },
        ratio: 0.75,
    },
    cadre_sq_creature: {
        win: {
            left: 18.8,
            top: 15.8,
            width: 62.6,
            height: 33.1,
        },
        socket: {
            x: 48.4,
            y: 11.9,
            d: 4.2,
        },
        text: {
            top: 60,
            bottom: 80.5,
            name: {
                top: 51.4,
                bottom: 56.3,
            },
        },
        ratio: 0.75,
    },
    cadre_sq_creature_rare: {
        win: {
            left: 18.9,
            top: 15.8,
            width: 62.5,
            height: 32.9,
        },
        socket: {
            x: 50,
            y: 15.4,
            d: 1.8,
        },
        text: {
            top: 60,
            bottom: 78.5,
            name: {
                top: 51.1,
                bottom: 56.1,
            },
        },
        ratio: 0.75,
    },
    cadre_sq_creature_leg: {
        win: {
            left: 18.9,
            top: 16.3,
            width: 62.2,
            height: 32.6,
        },
        socket: {
            x: 17.4,
            y: 15.7,
            d: 0.4,
        },
        text: {
            top: 60,
            bottom: 77.6,
            name: {
                top: 51.1,
                bottom: 56.3,
            },
        },
        ratio: 0.75,
    },
    cadre_sq_sort: {
        win: {
            left: 19.2,
            top: 15.7,
            width: 61.7,
            height: 35.7,
        },
        socket: null,
        text: {
            top: 61.5,
            bottom: 81.3,
            name: {
                top: 54,
                bottom: 59.2,
            },
        },
        ratio: 0.75,
    },
    cadre_sq_sort_rare: {
        win: {
            left: 18.9,
            top: 15.7,
            width: 61.8,
            height: 35.7,
        },
        socket: null,
        text: {
            top: 61.5,
            bottom: 79.8,
            name: {
                top: 54,
                bottom: 59.2,
            },
        },
        ratio: 0.75,
    },
    cadre_sq_sort_leg: {
        win: {
            left: 19,
            top: 17.2,
            width: 61.8,
            height: 34.4,
        },
        socket: null,
        text: {
            top: 61.6,
            bottom: 77.9,
            name: {
                top: 54,
                bottom: 59.3,
            },
        },
        ratio: 0.75,
    },
    cadre_el_creature: {
        win: {
            left: 18.1,
            top: 16.7,
            width: 64.2,
            height: 31,
        },
        socket: {
            x: 15.2,
            y: 11.2,
            d: 0.3,
        },
        text: {
            top: 60,
            bottom: 78.5,
            name: {
                top: 50,
                bottom: 55.3,
            },
        },
        ratio: 0.75,
    },
    cadre_el_creature_rare: {
        win: {
            left: 19.9,
            top: 17.1,
            width: 60.4,
            height: 32.5,
        },
        socket: {
            x: 34.7,
            y: 9.7,
            d: 0.1,
        },
        text: {
            top: 60,
            bottom: 76.4,
            name: {
                top: 52.1,
                bottom: 57.1,
            },
        },
        ratio: 0.75,
    },
    cadre_el_creature_leg: {
        win: {
            left: 18.5,
            top: 16.7,
            width: 62.6,
            height: 31,
        },
        socket: {
            x: 47.2,
            y: 15.8,
            d: 0.7,
        },
        text: {
            top: 60,
            bottom: 75.9,
            name: {
                top: 49.9,
                bottom: 55.3,
            },
        },
        ratio: 0.75,
    },
    cadre_el_sort: {
        win: {
            left: 18.2,
            top: 17.2,
            width: 63.3,
            height: 33.4,
        },
        socket: null,
        text: {
            top: 61,
            bottom: 80.5,
            name: {
                top: 53.1,
                bottom: 58.4,
            },
        },
        ratio: 0.75,
    },
    cadre_el_sort_rare: {
        win: {
            left: 18.2,
            top: 16.7,
            width: 63.8,
            height: 34.1,
        },
        socket: null,
        text: {
            top: 61.4,
            bottom: 77.5,
            name: {
                top: 53.3,
                bottom: 58.6,
            },
        },
        ratio: 0.75,
    },
    cadre_el_sort_leg: {
        win: {
            left: 18.2,
            top: 18.1,
            width: 63.3,
            height: 32.3,
        },
        socket: null,
        text: {
            top: 61.1,
            bottom: 76.9,
            name: {
                top: 53.1,
                bottom: 58.4,
            },
        },
        ratio: 0.75,
    },
    cadre_na_creature: {
        win: {
            left: 17.6,
            top: 16.3,
            width: 64.6,
            height: 33.8,
        },
        socket: {
            x: 31.2,
            y: 11.9,
            d: 1.1,
        },
        text: {
            top: 60.9,
            bottom: 80.9,
            name: {
                top: 53.1,
                bottom: 57.8,
            },
        },
        ratio: 0.75,
    },
    cadre_na_creature_rare: {
        win: {
            left: 17.8,
            top: 16.6,
            width: 64.3,
            height: 34.3,
        },
        socket: {
            x: 51.3,
            y: 13.5,
            d: 0.8,
        },
        text: {
            top: 62.1,
            bottom: 81.4,
            name: {
                top: 54,
                bottom: 58.8,
            },
        },
        ratio: 0.75,
    },
    cadre_na_creature_leg: {
        win: {
            left: 17.9,
            top: 16.4,
            width: 64.4,
            height: 33.8,
        },
        socket: {
            x: 41.7,
            y: 9.3,
            d: 0.7,
        },
        text: {
            top: 61.3,
            bottom: 78.4,
            name: {
                top: 53.3,
                bottom: 57.9,
            },
        },
        ratio: 0.75,
    },
    cadre_na_sort: {
        win: {
            left: 25.4,
            top: 16.6,
            width: 49.6,
            height: 30.9,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 79.7,
            name: {
                top: 50.4,
                bottom: 56,
            },
        },
        ratio: 0.75,
    },
    cadre_na_sort_rare: {
        win: {
            left: 25.1,
            top: 16.6,
            width: 49.9,
            height: 31,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 78.4,
            name: {
                top: 50.5,
                bottom: 56.1,
            },
        },
        ratio: 0.75,
    },
    cadre_na_sort_leg: {
        win: {
            left: 25.6,
            top: 17.2,
            width: 49,
            height: 30.4,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 77.9,
            name: {
                top: 50.6,
                bottom: 56.1,
            },
        },
        ratio: 0.75,
    },
    cadre_de_creature: {
        win: {
            left: 18.8,
            top: 16.6,
            width: 62.6,
            height: 32.7,
        },
        socket: {
            x: 54.4,
            y: 15.5,
            d: 1.3,
        },
        text: {
            top: 60.4,
            bottom: 78.9,
            name: {
                top: 51.7,
                bottom: 57.5,
            },
        },
        ratio: 0.75,
    },
    cadre_de_creature_rare: {
        win: {
            left: 18.2,
            top: 15.4,
            width: 63.8,
            height: 33.5,
        },
        socket: {
            x: 39.5,
            y: 10,
            d: 0.6,
        },
        text: {
            top: 60.1,
            bottom: 78.1,
            name: {
                top: 51.4,
                bottom: 57.3,
            },
        },
        ratio: 0.75,
    },
    cadre_de_creature_leg: {
        win: {
            left: 19.4,
            top: 16.4,
            width: 61.1,
            height: 32.6,
        },
        socket: {
            x: 54.5,
            y: 15.6,
            d: 1,
        },
        text: {
            top: 60,
            bottom: 77.3,
            name: {
                top: 51.4,
                bottom: 57.3,
            },
        },
        ratio: 0.75,
    },
    cadre_de_sort: {
        win: {
            left: 19.9,
            top: 16.9,
            width: 60.7,
            height: 32.6,
        },
        socket: null,
        text: {
            top: 60.3,
            bottom: 79.5,
            name: {
                top: 51.7,
                bottom: 57.5,
            },
        },
        ratio: 0.75,
    },
    cadre_de_sort_rare: {
        win: {
            left: 18.8,
            top: 16.6,
            width: 62.9,
            height: 32.9,
        },
        socket: null,
        text: {
            top: 60.3,
            bottom: 78.2,
            name: {
                top: 51.9,
                bottom: 57.6,
            },
        },
        ratio: 0.75,
    },
    cadre_de_sort_leg: {
        win: {
            left: 19.9,
            top: 16.3,
            width: 60.7,
            height: 33,
        },
        socket: null,
        text: {
            top: 60.1,
            bottom: 77.4,
            name: {
                top: 51.6,
                bottom: 57.3,
            },
        },
        ratio: 0.75,
    },
    cadre_fe_creature: {
        win: {
            left: 21.4,
            top: 16.4,
            width: 56.9,
            height: 31.7,
        },
        socket: {
            x: 16.3,
            y: 11.8,
            d: 0.1,
        },
        text: {
            top: 60,
            bottom: 75.3,
            name: {
                top: 50.5,
                bottom: 55.1,
            },
        },
        ratio: 0.75,
    },
    cadre_fe_creature_rare: {
        win: {
            left: 21.9,
            top: 16.6,
            width: 56,
            height: 33.8,
        },
        socket: {
            x: 45.3,
            y: 10.9,
            d: 0.6,
        },
        text: {
            top: 60.4,
            bottom: 76.4,
            name: {
                top: 52.6,
                bottom: 57.8,
            },
        },
        ratio: 0.75,
    },
    cadre_fe_creature_leg: {
        win: {
            left: 21.4,
            top: 19,
            width: 57.2,
            height: 31.4,
        },
        socket: {
            x: 13.1,
            y: 11.3,
            d: 0.6,
        },
        text: {
            top: 60.7,
            bottom: 75.3,
            name: {
                top: 52.6,
                bottom: 57.9,
            },
        },
        ratio: 0.75,
    },
    cadre_fe_sort: {
        win: {
            left: 20.7,
            top: 15.3,
            width: 58.1,
            height: 32.1,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 77,
            name: {
                top: 49.9,
                bottom: 54.5,
            },
        },
        ratio: 0.75,
    },
    cadre_fe_sort_rare: {
        win: {
            left: 20.7,
            top: 15.1,
            width: 58.5,
            height: 32.3,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 77.1,
            name: {
                top: 49.9,
                bottom: 54.6,
            },
        },
        ratio: 0.75,
    },
    cadre_fe_sort_leg: {
        win: {
            left: 21.3,
            top: 18.4,
            width: 57.4,
            height: 30,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 75.7,
            name: {
                top: 50.8,
                bottom: 55.3,
            },
        },
        ratio: 0.75,
    },
    cadre_sa_creature: {
        win: {
            left: 21.7,
            top: 18.2,
            width: 56.9,
            height: 32.7,
        },
        socket: {
            x: 21.8,
            y: 10.1,
            d: 0.4,
        },
        text: {
            top: 60.9,
            bottom: 80,
            name: {
                top: 53,
                bottom: 58.5,
            },
        },
        ratio: 0.75,
    },
    cadre_sa_creature_rare: {
        win: {
            left: 22.2,
            top: 16.5,
            width: 56,
            height: 34.4,
        },
        socket: null,
        text: {
            top: 61.1,
            bottom: 80.1,
            name: {
                top: 53,
                bottom: 58.5,
            },
        },
        ratio: 0.75,
    },
    cadre_sa_creature_leg: {
        win: {
            left: 21.9,
            top: 20.5,
            width: 56.1,
            height: 31.3,
        },
        socket: {
            x: 24.4,
            y: 11.3,
            d: 0.3,
        },
        text: {
            top: 61.8,
            bottom: 78.2,
            name: {
                top: 54.2,
                bottom: 59.3,
            },
        },
        ratio: 0.75,
    },
    cadre_sa_sort: {
        win: {
            left: 19.3,
            top: 14.9,
            width: 61.8,
            height: 32.1,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 81.7,
            name: {
                top: 49.3,
                bottom: 54.8,
            },
        },
        ratio: 0.75,
    },
    cadre_sa_sort_rare: {
        win: {
            left: 19.2,
            top: 15.4,
            width: 61.9,
            height: 31.6,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 80.9,
            name: {
                top: 49.3,
                bottom: 54.8,
            },
        },
        ratio: 0.75,
    },
    cadre_sa_sort_leg: {
        win: {
            left: 19.6,
            top: 19.1,
            width: 61,
            height: 28.8,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 80.3,
            name: {
                top: 50.1,
                bottom: 55.4,
            },
        },
        ratio: 0.75,
    },
    cadre_pi_creature: {
        win: {
            left: 19,
            top: 15.5,
            width: 62.2,
            height: 32.3,
        },
        socket: {
            x: 21.5,
            y: 9.9,
            d: 0.3,
        },
        text: {
            top: 60,
            bottom: 75.1,
            name: {
                top: 50.3,
                bottom: 55.5,
            },
        },
        ratio: 0.75,
    },
    cadre_pi_creature_rare: {
        win: {
            left: 19.3,
            top: 15.5,
            width: 61.7,
            height: 32.3,
        },
        socket: {
            x: 54.6,
            y: 11.4,
            d: 0.1,
        },
        text: {
            top: 60,
            bottom: 75.1,
            name: {
                top: 50.3,
                bottom: 55.6,
            },
        },
        ratio: 0.75,
    },
    cadre_pi_creature_leg: {
        win: {
            left: 19.6,
            top: 17.6,
            width: 60.7,
            height: 29.3,
        },
        socket: {
            x: 50.1,
            y: 14,
            d: 1.9,
        },
        text: {
            top: 60,
            bottom: 74.5,
            name: {
                top: 49.4,
                bottom: 54.8,
            },
        },
        ratio: 0.75,
    },
    cadre_pi_sort: {
        win: {
            left: 20.6,
            top: 15,
            width: 58.8,
            height: 32.4,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 74.8,
            name: {
                top: 50,
                bottom: 55.2,
            },
        },
        ratio: 0.75,
    },
    cadre_pi_sort_rare: {
        win: {
            left: 21.1,
            top: 15.3,
            width: 57.9,
            height: 33.4,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 74.5,
            name: {
                top: 51.1,
                bottom: 56.3,
            },
        },
        ratio: 0.75,
    },
    cadre_pi_sort_leg: {
        win: {
            left: 21.4,
            top: 18.8,
            width: 57.5,
            height: 30.9,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 74.8,
            name: {
                top: 52,
                bottom: 57,
            },
        },
        ratio: 0.75,
    },
    cadre_dr_creature: {
        win: {
            left: 19.6,
            top: 16.6,
            width: 61.3,
            height: 32.7,
        },
        socket: {
            x: 52.8,
            y: 9.2,
            d: 0.3,
        },
        text: {
            top: 60.2,
            bottom: 77.9,
            name: {
                top: 51.8,
                bottom: 57.3,
            },
        },
        ratio: 0.75,
    },
    cadre_dr_creature_rare: {
        win: {
            left: 18.3,
            top: 18.9,
            width: 63.3,
            height: 33.3,
        },
        socket: {
            x: 51.1,
            y: 15.6,
            d: 1.3,
        },
        text: {
            top: 62.1,
            bottom: 78.6,
            name: {
                top: 54.3,
                bottom: 59.6,
            },
        },
        ratio: 0.75,
    },
    cadre_dr_creature_leg: {
        win: {
            left: 19.2,
            top: 21.5,
            width: 61.9,
            height: 30.8,
        },
        socket: {
            x: 33,
            y: 8.3,
            d: 0.6,
        },
        text: {
            top: 62.1,
            bottom: 76.7,
            name: {
                top: 54.3,
                bottom: 59.6,
            },
        },
        ratio: 0.75,
    },
    cadre_dr_sort: {
        win: {
            left: 19.6,
            top: 17.3,
            width: 61.1,
            height: 30,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 80.7,
            name: {
                top: 49.6,
                bottom: 54.8,
            },
        },
        ratio: 0.75,
    },
    cadre_dr_sort_rare: {
        win: {
            left: 20.1,
            top: 16.5,
            width: 60,
            height: 30.3,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 78,
            name: {
                top: 49.2,
                bottom: 54.9,
            },
        },
        ratio: 0.75,
    },
    cadre_dr_sort_leg: {
        win: {
            left: 21.7,
            top: 18.6,
            width: 56.8,
            height: 27.1,
        },
        socket: null,
        text: {
            top: 60,
            bottom: 76,
            name: {
                top: 48.1,
                bottom: 54,
            },
        },
        ratio: 0.75,
    },
    cadre_h_plateau: {
        win: {
            left: 13.8,
            top: 13.2,
            width: 72.5,
            height: 65.3,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_o_plateau: {
        win: {
            left: 14.7,
            top: 14.3,
            width: 70.7,
            height: 64.6,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_sq_plateau: {
        win: {
            left: 18.5,
            top: 16.1,
            width: 63.1,
            height: 65,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_el_plateau: {
        win: {
            left: 19.4,
            top: 16.5,
            width: 61.1,
            height: 59.3,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_na_plateau: {
        win: {
            left: 19.2,
            top: 17.4,
            width: 61.8,
            height: 60.2,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_de_plateau: {
        win: {
            left: 18.1,
            top: 16.6,
            width: 64,
            height: 60.5,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_fe_plateau: {
        win: {
            left: 20.6,
            top: 15.5,
            width: 59,
            height: 59,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_sa_plateau: {
        win: {
            left: 20,
            top: 18.4,
            width: 60.3,
            height: 62.1,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_pi_plateau: {
        win: {
            left: 19.2,
            top: 17.1,
            width: 61.8,
            height: 59.5,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
    cadre_dr_plateau: {
        win: {
            left: 19.3,
            top: 17.7,
            width: 61.3,
            height: 58.3,
        },
        socket: null,
        text: null,
        ratio: 0.75,
    },
};
