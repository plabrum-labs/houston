import { FACING_LEFT } from "../object/pose";
import { isSmall, runStage, stage } from "./stage";

const FIRED_CLAY = 1;
const material = Number(stage.dataset.tone);

runStage(() => {
  const wide = innerWidth / stage.clientHeight;
  const small = isSmall();
  return {
    material,
    backdrop: material,
    white: -9,
    form: 1,
    spin: FACING_LEFT,
    // Kiln's stage holds the sentence instead of the object.
    shown: material === FIRED_CLAY ? 0 : 1,
    zoom: small ? 1.04 * wide : 1,
    center: small ? [-0.01 * wide, 0.14] : [wide * 0.2 - 0.08, 0.04],
  };
});
