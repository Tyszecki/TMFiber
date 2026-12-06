import type messages from "../../messages/pl.json";

/** Keys of the "Pages" namespace (page titles). */
export type PageTitleKey = keyof (typeof messages)["Pages"];
