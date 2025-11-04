// ########################################################################################
// #region Rf-Lib
// Library functions used in all missions



// #region EventHandling
/**
 * Handling of button events for UI.
 */
export async function OnPlayerUIButtonEvent(eventPlayer: mod.Player, eventUIWidget: mod.UIWidget, eventUIButtonEvent: mod.UIButtonEvent) {
  let name = mod.GetUIWidgetName(eventUIWidget);

  /* All events except "buttonDown" do not seem to do anything? */
  if (mod.Equals(eventUIButtonEvent, mod.UIButtonEvent.ButtonDown)) {

    let widget = RfLib.UI.getEventComponent(name, eventPlayer);
    if (widget != null) {
      (widget as unknown as RfLib.UI.Components.I_ClickableComponent).fire_onClick?.();
    } else {
      RfLib.Log.log("ButtonDown event on unknown button: \#; known buttons: \#", name, RfLib.UI.registeredEventComponents(eventPlayer));
    }
  }
}
// #endregion EventHandling

namespace RfLib {

  //#region Utility

  export namespace ModUtil {
    export interface Position2D {
      x: number
      y: number
    }

    export interface Position extends Position2D {
      z: number
    }

    export interface Size2D {
      w: number
      h: number
    }

    export interface Bounds2D extends Position2D, Size2D { }

    /**
     * Creates a mod.Vector with 2 dimensions.
     */
    export function vec2(x: number, y: number): mod.Vector {
      return mod.CreateVector(x, y, 0);
    }

    /**
     * Creates a mod.Vector with 3 dimensions.
     */
    export function vec3(x: number, y: number, z: number): mod.Vector {
      return mod.CreateVector(x, y, z);
    }

    /** Creates a 3-dimensional position from a mod.Vector */
    export function fromVector(vec: mod.Vector): Position {
      return { x: mod.XComponentOf(vec), y: mod.YComponentOf(vec), z: mod.ZComponentOf(vec) };
    }

    /** Creates a 2-dimensional position from a mod.Vector */
    export function fromVector2D(vec: mod.Vector): Position2D {
      return { x: mod.XComponentOf(vec), y: mod.YComponentOf(vec) };
    }

    /** Creates a 2-dimensional size from a mod.Vector */
    export function fromVectorSize2D(vec: mod.Vector): Size2D {
      return { w: mod.XComponentOf(vec), h: mod.YComponentOf(vec) };
    }

    export function getPlayerClass(player: mod.Player): RfLib.ModUtil.SoldierClass {
      for (let i = 0; i < RfLib.ModUtil.SoldierClass.Support; i++) {
        let modClass = resolveSoldierClass(i);
        if (mod.IsSoldierClass(player, modClass)) return i;
      }
      return 0;
    }

    /**
     * Must be identical to mod.SoldierClass
     */
    export enum SoldierClass {
      Assault,
      Engineer,
      Support,
      Recon
    }

    export function resolveSoldierClass(soldierClass: SoldierClass): mod.SoldierClass {
      if (soldierClass == SoldierClass.Assault) return mod.SoldierClass.Assault;
      if (soldierClass == SoldierClass.Engineer) return mod.SoldierClass.Engineer;
      if (soldierClass == SoldierClass.Support) return mod.SoldierClass.Support;
      if (soldierClass == SoldierClass.Recon) return mod.SoldierClass.Recon;
      return mod.SoldierClass.Assault
    }
  }

  export namespace NumberUtil {
    /**
     * Returns a random number between min (inclusive) and max (inclusive, with the given amount of decimal places)
     */
    export function random(min: number, max: number, decimalPlaces: number) {
      return randomInt(min * (10 ** decimalPlaces), max * (10 ** decimalPlaces)) / (10 ** decimalPlaces);
    }

    /**
     * Returns a random integer between min (inclusive) and max (inclusive).
     */
    export function randomInt(min: number, max: number): number {
      min = Math.ceil(min);
      max = Math.floor(max);
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
        * Clamp the number to the given values, inclusive.
        */
    export function clampNumber(input: number, min: number, max: number): number {
      if (min == null) min = 0;
      if (max == null) max = Number.MAX_VALUE;

      return Math.min(Math.max(input, min), max);
    }
  }

  export namespace StringUtil {
    /**
     * Returns true if the string is null, 0-length or consists only of whitespaces
     */
    export function isEmpty(input: string | any): boolean {
      if (input == null) return true;

      if (typeof input !== "string") input = input.toString();

      return input.replaceAll(" ", "").length <= 0;
    }
  }

  export namespace Log {

    export function out(obj: any, nested = true): string {
      // Output null and undefined objects
      if (obj === null) return "null";
      if (obj === undefined) return "undefined";

      // Join array, if nested is enabled log() will be called for every object in the array
      if (Array.isArray(obj)) return "[" + (nested ? obj.map(o => out(o, nested)) : obj).join(", ") + "]";

      // Not an array and not an object, just return as string
      if (typeof obj !== "object") return obj.toString();

      // Handling for special objects, which are output separately
      let keys = Object.keys(obj);

      if (keys.length == 0) {
        return obj.toString?.() || "{object}";
      }

      // Generic object handling
      let str = "{";
      for (let key of keys) {
        let val = obj[key];

        // Ignore constructor and functions
        if (key === "constructor") continue;
        if (typeof val === "function") continue;

        if (str.length > 1) str += "; ";

        str += key + "=";

        if (typeof val === "object") {
          if (nested) {
            str += out(val, nested);
          } else {
            str += "{" + Object.keys(val).length + "-keys}";
          }
        } else if (Array.isArray(val)) {
          str += "[" + (nested ? obj.map((o: any) => out(o, nested)) : obj).join(", ") + "]";
        } else {
          str += val;
        }
      }

      return str + "}";
    }

    /**
     * Logs the given messages, replacing instances of "\#" with the provided arguments
     */
    export function logDirect(message: String, ...args: any[]): void {
      if (args != undefined && args.length > 0) {
        let idx = -1;
        while ((idx = message.indexOf("\#", idx + 1)) >= 0) {
          let replace = args.length > 0 ? out(args.shift()) : "";
          message = message.substring(0, idx) + replace + message.substring(idx + 1);
        }
      }

      console.log(message);
    }

    /**
     * If forPrefix is a non-null non-empty string, logs the message with the given arguments
     */
    export function log(forPrefix: string | null, message: string, ...args: any[]): void {
      if (!StringUtil.isEmpty(forPrefix)) {
        logDirect(forPrefix + ": " + message, ...args);
      }
    }

    /**
     * If condition is true, logs the message with the given arguments
     */
    export function logCnd(message: string, condition: boolean, ...args: any[]): void {
      if (condition) logDirect(message, ...args);
    }
  }

  export namespace Util {

    export const Alphabet = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"];

    /** Forces object to be given type T */
    export function mustBe<T>(arg: any): arg is T {
      return true;
    }

    /** Object to be given type T */
    export function typeGuard<T extends ObjType, ObjType>(arg: ObjType | undefined | null, predicate: (arg: ObjType) => boolean): arg is T {
      if (arg == null) return false;
      return predicate(arg);
    }

    export function randomArrayEntry<T>(array: T[]): T | null {
      if (array == null || array.length == 0) return null;
      return array[Math.floor(Math.random() * array.length)];
    }

    export function randomArrayIndex(array: any[]): number {
      if (array == null || array.length == 0) return -1;
      return Math.floor(Math.random() * array.length);
    }

    /**
     * Selects a specified amount of random entries from an array.
     * @param array 
     * @param count How many elements to select. If allowDuplicate is false and the supplied array has less elements than this, only those elements are returned.
     * @param allowDuplicate If true, an entry can be selected multiple times
     * @returns as array
     */
    export function randomArrayEntries<T>(array: T[], count: number, allowDuplicate: boolean): T[] {
      let workArray = [...array];
      let result = [];
      while (result.length < count) {
        let index = randomArrayIndex(workArray);
        result.push(workArray[index]);

        if (!allowDuplicate) {
          workArray.splice(index, 1);
          if (workArray.length == 0) break;
        }
      }

      return result;
    }

    export function selectWeighted(weights: { [key: string]: number }): string {
      let sum = 0;
      let accumulated = Object.values(weights).map((value => sum += value));
      let totalChances = accumulated[accumulated.length - 1];

      let chance = NumberUtil.random(0, totalChances, 2);
      let index = accumulated.findIndex(val => chance <= val);
      return Object.keys(weights)[index];
    }

    export function applyWeightModifiersMultiply(weights1: { [key: string | number]: number }, weights2: { [key: string | number]: number }): { [key: string | number]: number } {
      let out: { [key: string | number]: number } = {};

      for (let key in weights1) {
        out[key] = weights1[key] * (weights2[key] == null ? 1 : weights2[key]);
      }
      for (let key in weights2) {
        if (out[key] == null) out[key] = weights2[key];
      }

      return out;
    }

    export function applyWeightModifiersAdd(weights1: { [key: string | number]: number }, weights2: { [key: string | number]: number }): { [key: string | number]: number } {
      let out: { [key: string | number]: number } = {};

      for (let key in weights1) {
        out[key] = weights1[key] + (weights2[key] == null ? 0 : weights2[key]);
      }
      for (let key in weights2) {
        if (out[key] == null) out[key] = weights2[key];
      }

      return out;
    }
  }

  export namespace ObjectUtil {
    /**
     * Returns the first key of the given object where the value matches the predicate. Returns -1 if no matching value is found.
     * For objects where every value has the same type, a ValueType can be specified which is automatically applied to the predicate.
     * @see filter to get all matching keys
     */
    export function matchingKey<ValueType>(obj: { [key: string]: ValueType }, predicate: (value: ValueType) => boolean): number {
      if (obj == null) return -1;
      for (let key of Object.keys(obj)) {
        if (predicate(obj[key])) return Number(key);
      }
      return -1;
    }

    /**
     * Filters the given object based on a predicate. The resulting object will only contain keys and values that match the predicate.
     * For objects where every value has the same type, a ValueType can be specified which is automatically applied to the predicate.
     * @see matchingKey to get the first matching key
     */
    export function filter<ValueType>(obj: { [key: string]: ValueType }, predicate: (value: ValueType) => boolean): void {
      if (obj == null) return;
      for (let key of Object.keys(obj)) {
        if (!predicate(obj[key])) delete obj[key];
      }
    }

    /**
     * Filters the given object based on a predicate. The resulting array will only contain values that match the predicate.
     * For objects where every value has the same type, a ValueType can be specified which is automatically applied to the predicate.
     */
    export function filterValues<ValueType>(obj: { [key: string]: ValueType }, predicate: (value: ValueType) => boolean): ValueType[] {
      if (obj == null) return [];
      let arr = [];
      for (let key of Object.keys(obj)) {
        if (predicate(obj[key])) arr.push(obj[key]);
      }
      return arr;
    }

    /**
     * Returns a sorted list of the keys of this object. Does not include nested keys for object values.
     * For objects where every value has the same type, a ValueType can be specified which is automatically applied to the predicate.
     */
    export function sortKeys<ValueType>(obj: { [key: string]: ValueType }, predicate: (a: ValueType, b: ValueType) => number): string[] {
      if (obj == null) return [];
      return Object.keys(obj)
        .sort((a, b) => predicate(obj[a], obj[b]));
    }

    /**
     * Returns a filtered list of the keys of this object. Does not include nested keys for object values.
     * For objects where every value has the same type, a ValueType can be specified which is automatically applied to the predicate.
     */
    export function filterKeys<ValueType>(obj: { [key: string]: ValueType }, predicate: (value: ValueType) => boolean): string[] {
      if (obj == null) return [];
      return Object.keys(obj)
        .filter(key => predicate(obj[key]));
    }
  }

  //#endregion Utility

  // #region Config Constants that can be used for tweaking

  export const UI_SCREEN_MARGIN = 100;
  export const UI_SCREEN_PADDING = 10;
  export const UI_SCREEN_WIDTH = 1920;
  export const UI_SCREEN_HEIGHT = 1080;

  export const UI_MENU_BG = ModUtil.vec3(0.25, 0.25, 0.25);
  export const UI_MENU_BG_ALPHA = 0.75;

  export const UI_BG = ModUtil.vec3(0.05, 0.05, 0.05);
  export const UI_FG = ModUtil.vec3(0.75, 0.75, 0.75);
  export const UI_FG_DISABLED = ModUtil.vec3(0.5, 0.5, 0.5);
  export const UI_FG_PRESSED = ModUtil.vec3(0.6, 0.6, 0.8);
  export const UI_FG_HOVER = ModUtil.vec3(1, 1, 1);
  export const UI_FG_FOCUS = ModUtil.vec3(1, 1, 1);

  export const UI_TEXT = 24;
  export const UI_TEXT_LABEL_SMALL = 30;
  export const UI_TEXT_LABEL = 40;
  export const UI_TEXT_SUBTITLE = 46;
  export const UI_TEXT_TITLE = 52;

  // #endregion Config

  // #region Const Constants which should not have to be changed

  export const UI_PREFIX_SEPARATOR = "::";
  export const UI_PREFIX_CLOSE = "CLOSE";
  export const UI_PREFIX_TITLE = "TITLE";

  // #endregion Const

  /**
   * Holds UI information and provides functions for storage and access.
   * All screens, components and uiWidgets are created per player, and as such must be stored per player
   */
  export namespace UI {
    /**
     * UI information per player.
     */
    export interface PlayerUI {
      screens: { [name: string]: Screens.Screen<Screens.ScreenConfiguration> }
      components: { [name: string]: Components.Component }
      eventComponents: { [name: string]: Components.Component }
    }

    let uis: { [playerId: number]: PlayerUI } = {};
    let globalScreens: { [name: string]: Screens.Screen<Screens.ScreenConfiguration> } = {};

    /**
     * Return existing screen for player. If no screen for the given name is found and constructor is provided, will construct the screen and then return it.
     * @param name Name of the screen, should be unique per player.
     * @param player Player this screen is for
     * @param constructor Constructor to create screen if it does not exist yet
     * @returns The existing or constructed screen, or null if screen is not found and no constructor is provided
     */
    export function getOrConstructScreen(name: string, player: mod.Player | null, constructor?: () => Screens.Screen<Screens.ScreenConfiguration>): Screens.Screen<Screens.ScreenConfiguration> | null {
      let existingScreen = UI.getScreen(name, player);
      if (existingScreen != undefined) {
        return existingScreen;
      }

      if (constructor != null) {
        let screen = constructor();
        UI.registerScreen(screen, player);
        return screen;
      }

      return null;
    }

    /**
     * Ensures data for the given player is created to prevent exceptions
     */
    function ensurePlayerData(playerId: number) {
      if (uis[playerId] == null) {
        uis[playerId] = {
          screens: {},
          components: {},
          eventComponents: {}
        };
      }
    }

    /**
     * Register a screen for the given player or globally. All screens should be registered.
     */
    export function registerScreen(screen: Screens.Screen<Screens.ScreenConfiguration>, player: mod.Player | null) {
      if (player != null) {
        let playerId = mod.GetObjId(player);
        ensurePlayerData(playerId);
        uis[playerId].screens[screen.getName()] = screen;
      } else {
        globalScreens[screen.getName()] = screen;
      }
    }

    /**
     * Registers a component; required to retrieve component later. Only possible if player is given, otherwise the component is ignored
     */
    export function registerComponent(component: Components.Component, player: mod.Player | null) {
      if (player != null) {
        let playerId = mod.GetObjId(player);
        ensurePlayerData(playerId);
        uis[playerId].components[component.getName()] = component;
      }
    }

    /**
     * Registers a component for eventhandling. Only required for components that have to be called on mod events.
     */
    export function registerEventComponent(component: Components.Component, player: mod.Player | null) {
      if (player != null) {
        let playerId = mod.GetObjId(player);
        ensurePlayerData(playerId);
        uis[playerId].eventComponents[component.getName()] = component;
      }
    }

    /**
     * Removes a previously registered component
     */
    export function removeEventComponent(component: string, player: mod.Player) {
      let playerId = mod.GetObjId(player);
      ensurePlayerData(playerId);

      if (uis[playerId].eventComponents[component]) delete uis[playerId].eventComponents[component];
    }

    /**
     * Get a named screen for the given player or from globals, or null if it can't be found
     */
    export function getScreen(name: string, player: mod.Player | null): Screens.Screen<Screens.ScreenConfiguration> | null {
      if (player) {
        let playerId = mod.GetObjId(player);
        if (uis[playerId] == null) {
          RfLib.Log.log("getScreen()", "Cannot getScreen \# for player \#; player has no UIs", name, playerId)
          return null;
        }

        if (uis[playerId].screens[name] == null) {
          RfLib.Log.log("getScreen()", "Cannot getScreen \# for player \#; player does not have screen, player screens: \#", name, playerId, Object.keys(uis[playerId].screens));
          return null;
        }

        return uis[playerId].screens[name];
      } else {
        if (globalScreens[name] == null) {
          RfLib.Log.log("getScreen()", "Cannot getScreen \# globally; screen does not exist, global screens: \#", name, Object.keys(globalScreens));
          return null;
        }
        return globalScreens[name];
      }
    }

    /**
     * Get component of given type by the given name and for the given player.
     */
    export function getComponent<T extends Components.Component>(name: string, player: mod.Player): T | null {
      let playerId = mod.GetObjId(player);
      if (uis[playerId] == null) {
        RfLib.Log.log("getComponent()", "Cannot getComponent \# for player \#; player has no UIs", name, playerId)
        return null;
      }

      if (uis[playerId].components[name] == null) {
        RfLib.Log.log("getComponent()", "Cannot getComponent \# for player \#; player does not have component, player components: \#", name, playerId, Object.keys(uis[playerId].components));
        return null;
      }

      return uis[playerId].components[name] as T;
    }

    /**
     * Get event component of given type by the given name and for the given player.
     * Only components registered for events with registerEventComponent() can be found this way.
     */
    export function getEventComponent<T extends Components.Component>(name: string, player: mod.Player): T | null {
      let playerId = mod.GetObjId(player);
      if (uis[playerId] == null) {
        RfLib.Log.log("getEventComponent()", "Cannot getEventComponent \# for player \#; player has no UIs", name, playerId)
        return null;
      }

      if (uis[playerId].eventComponents[name] == null) {
        RfLib.Log.log("getEventComponent()", "Cannot getComponent \# for player \#; player does not have component as event, player event components: \#", name, playerId, Object.keys(uis[playerId].eventComponents));
        return null;
      }

      return uis[playerId].eventComponents[name] as T;
    }

    /**
     * Gets list of registered event components for the given player
     */
    export function registeredEventComponents(player: mod.Player): string[] {
      let playerId = mod.GetObjId(player);
      if (uis[playerId] == null) {
        return [];
      }

      return Object.keys(uis[playerId].eventComponents);
    }

    /**
     * Closes the given screen for the given player, or all players respective globally if player is not specified.
     */
    export function closeScreen(name: string, player?: mod.Player): boolean {
      if (player != undefined) {

        // Close screen for one player
        let screen: Screens.Screen<Screens.ScreenConfiguration> | null = getScreen(name, player);
        if (screen != null) {
          screen.close();
          return true;
        }
        return false;
      } else {

        // Close globally
        if (globalScreens[name] != null) {
          globalScreens[name].close();
          return true;
        }

        // Close screen for all players
        let anyClosed = false;
        for (let player in uis) {
          if (uis[player].screens[name] != null) {
            uis[player].screens[name].close();
            anyClosed = true;
          }
        }
        return anyClosed;
      }
    }

    /**
     * Relative position of an element to another.
     * Note that this is dependent on the UiAnchor of the elements, the enum is correct for a Top-Left anchor.
     */
    export enum RelativePosition {
      TOP,
      RIGHT,
      BOTTOM,
      LEFT
    }

    export enum HorizontalAlign {
      Center, Left, Right
    }

    export enum VerticalAlign {
      Bottom, Middle, Top
    }


    export namespace Components {

      /**
       * Components are RfLib's implementation of UI.
       * They are named components for clear distinction to mod widgets. Mod widgets are single widgets, for example a button or text, while components are one element in the UI, like a number input that has a textwidget, two buttonwidgets and potentially a label.
       * Components must contain one uiWidget, which must be created by subclasses. For simple components this could be a Text or Button widget, while for complex components with subcomponents this is a container.
       * Components can have subcomponents, the parent of which should be the uiWidget of the component.
       */
      export abstract class Component {
        protected configuration: ComponentConfiguration;
        protected screen: Screens.Screen<Screens.ScreenConfiguration>;
        protected parent: mod.UIWidget;
        protected uiWidget!: mod.UIWidget;
        protected labelComponent: LabelComponent | null = null;
        protected subComponents: Component[] = [];

        constructor(config: ComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          this.configuration = this.setDefaults(config);
          this.verifyConfiguration(this.configuration);
          this.parent = parent == null ? screen.getRoot() : parent;
          this.screen = screen;

          this.beforeCreation();
          this.createWidget();
          this.registerWidget();
          this.createSubcomponents();

          if (this.configuration.label) this.doCreateLabel();

          this.afterCreation();
          UI.registerComponent(this, this.screen.getPlayer());
        }

        /**
         * Sets default value for optional configuration properties.
         * Should be overridden by all subclasses with their specific configuration types to ensure proper mapping.
         */
        protected setDefaults(config: ComponentConfigurationPartial): ComponentConfiguration {
          return {
            name: config.name,
            bounds: {
              x: config.bounds.x || 0,
              y: config.bounds.y || 0,
              w: config.bounds.w || 0,
              h: config.bounds.h || 0
            },
            anchor: config.anchor || mod.UIAnchor.TopLeft,
            enabled: config.enabled === false ? false : true,
            hidden: config.hidden,
            label: config.label
          }
        }

        protected verifyConfiguration(config: ComponentConfiguration) {
          if (config.bounds.w <= 0) {
            RfLib.Log.log("verifyConfiguration()", "Illegal bounds on \#; width is invalid: \#", config.name, config.bounds.w);
          }
          if (config.bounds.h <= 0) {
            RfLib.Log.log("verifyConfiguration()", "Illegal bounds on \#; height is invalid: \#", config.name, config.bounds.h);
          }
        }

        /**
         * Default implementation of widget creation which creates an empty container and assigns it as this.uiWidget.
         * Subclasses may override this function to create a different widget. Widget must use this.configuration.name as it's name.
         */
        protected createWidget() {
          mod.AddUIContainer(this.configuration.name, RfLib.ModUtil.vec2(this.configuration.bounds.x, this.configuration.bounds.y), RfLib.ModUtil.vec2(this.configuration.bounds.w, this.configuration.bounds.h), this.configuration.anchor, this.parent, this.configuration.hidden !== true, 0, ModUtil.vec3(0, 0, 0), 0, mod.UIBgFill.None);
        }

        /**
         * Subclasses may override this function to create subcomponents. Default implementation is empty.
         */
        protected createSubcomponents() { }

        /**
         * Subclasses may override this function to execute code before creation of the component, for example setting default values.
         */
        protected beforeCreation() { }

        /**
         * Subclasses may override this function to execute code after creation of the component, for example event registration.
         */
        protected afterCreation() { }

        /**
         * Finds the widget created by createWidget() to register it as this.uiWidget, also sets up background
         */
        protected registerWidget() {
          let widget = mod.FindUIWidgetWithName(this.configuration.name, this.parent);
          if (widget == null) {
            RfLib.Log.log("registerWidget()", "Component without uiWidget created: \#; parent: \#", this.configuration.name, mod.GetUIWidgetName(this.parent));
          } else {
            this.uiWidget = widget;

            if (this.configuration.background != null) {
              mod.SetUIWidgetBgColor(this.uiWidget, this.configuration.background.color);
              mod.SetUIWidgetBgAlpha(this.uiWidget, this.configuration.background.alpha || 1);
              mod.SetUIWidgetBgFill(this.uiWidget, this.configuration.background.fill);
            }
          }
        }

        /**
         * Adds the component to subcomponent. Should always be called when components are created within others.
         */
        protected buildSubcomponent<T extends Component>(component: T): T {
          this.subComponents.push(component);
          return component;
        }

        /**
         * Name of this component. Widgets and subcomponent may have a different name.
         * For components with eventhandling-widgets, the component must have the same name as the widget.
         */
        getName() {
          return this.configuration.name;
        }

        /**
         * Position and size of this component.
         */
        getBounds() {
          return this.configuration.bounds;
        }

        /**
         * Anchor of this component.
         */
        getAnchor() {
          return this.configuration.anchor;
        }

        /**
         * Show or hide this component. Automatically applied to widget of this component.
         */
        setHidden(hidden: boolean) {
          this.configuration.hidden = hidden;

          if (this.uiWidget != null) mod.SetUIWidgetVisible(this.uiWidget, this.configuration.hidden !== true);
        }

        /**
         * Enable or disable this component. Automatically applied to widget of this component as well as any subcomponents.
         * Currently only buttons can be enabled or disabled.
         */
        setEnabled(enabled: boolean) {
          this.configuration.enabled = enabled;
          if (this.uiWidget != null) mod.SetUIButtonEnabled(this.uiWidget, this.configuration.enabled);

          for (let comp of this.subComponents) {
            comp.setEnabled(this.configuration.enabled);
          }
        }

        /**
         * Set new bounds and calls updateBounds() which moves component to new position in GUI.
         * Not automatically applied to subcomponents since they should be dependent on a container widget.
         * Subclasses may implement this function to apply additional behaviour to subcomponents.
         */
        setBounds(bounds: Partial<RfLib.ModUtil.Bounds2D>) {
          for (let key in bounds) {
            let val = bounds[key as keyof RfLib.ModUtil.Bounds2D];
            if (val == null) continue;
            this.configuration.bounds[key as keyof RfLib.ModUtil.Bounds2D] = val;
          }
          this.updateBounds();
        }

        /**
         * Updates widgets to reflect new bounds and anchor. Generally only needs to be called after bounds or anchor is changed.
         */
        protected updateBounds() {
          // Update widgets
          if (this.uiWidget != null) {
            Util.positionWidget(this.uiWidget, this.configuration.bounds);
            mod.SetUIWidgetAnchor(this.uiWidget, this.configuration.anchor);
          }

          // Refreshes position on label based on our new position
          if (this.labelComponent != null) this.labelComponent.setRelativePosition();
        }

        /**
         * Registers this component for events. During eventhandling it will be checked if an event is applicable to it (for example because it has a fire_onClick() function).
         * Component classes that are not registered are never checked even if they would include event handling.
         * Individual components shouldn't have to be registered during usage, as classes of eventcomponents register themselves automatically.
         */
        protected registerForEvents() {
          UI.registerEventComponent(this, this.screen.getPlayer());
        }

        /**
         * Removes this component by deleting it's widget and then also removes all subcomponents.
         */
        remove() {
          if (this.uiWidget != null) mod.DeleteUIWidget(this.uiWidget);
          let player = this.screen.getPlayer();
          if (player != null) UI.removeEventComponent(this.configuration.name, player);

          for (let comp of this.subComponents) {
            comp.remove();
          }
        }

        /**
         * Creates a label from the given configuration.
         * If there is an existing label it is replaced by the new label.
         */
        createLabel(configuration: LabelComponentConfigrationCreation) {
          this.configuration.label = configuration;
          this.doCreateLabel();
        }

        /**
         * Actually creates a label based on the config. Automatically called during create if a label configuration exists.
         */
        private doCreateLabel() {
          if (this.labelComponent) {
            this.labelComponent.remove();
          }

          if (this.configuration.label != null) {
            let labelConfig: LabelComponentConfiguration = {
              name: this.configuration.name + "_label",
              bounds: {
                x: 0,
                y: 0,
                w: this.configuration.label.labelsize.w,
                h: this.configuration.label.labelsize.h
              },
              anchor: mod.UIAnchor.TopLeft,
              labelPosition: this.configuration.label.position,
              margin: this.configuration.label.margin || 0,
              text: this.configuration.label.text,
              size: this.configuration.label.textsize || UI_TEXT_LABEL,
              textAnchor: mod.UIAnchor.TopLeft,
              enabled: true,
              hidden: this.configuration.hidden,
              label: undefined
            }
            this.labelComponent = new LabelComponent(labelConfig, this.screen, this, this.uiWidget);
          }
        }

        /**
         * Returns the label of this component.
         */
        getLabel(): LabelComponent | null {
          return this.labelComponent;
        }
      }
      export interface ComponentConfigurationPartial {
        name: string
        bounds: Partial<RfLib.ModUtil.Bounds2D>
        anchor?: mod.UIAnchor
        label?: LabelComponentConfigrationCreation
        hidden?: boolean
        enabled?: boolean
        background?: ComponentBackground
      }
      export interface ComponentConfiguration extends ComponentConfigurationPartial {
        bounds: RfLib.ModUtil.Bounds2D
        anchor: mod.UIAnchor
      }
      export interface ComponentBackground {
        fill: mod.UIBgFill,
        color: mod.Vector,
        alpha?: number
      }

      /**
       * A component that can be directly clicked on and must be handled during UI-Events. Implementors should call registerForEvents().
       * The onClick event is fired based on mod-UI-code whenever a widget with the same name as the component is clicked on.
       */
      export abstract class I_ClickableComponent {
        fire_onClick: (() => void) | undefined;
        abstract onClick(callback: () => void): void
      }

      /**
       * A component that has a value that may be changed. Saving the provided callback and later calling it during an event is done by the component itself.
       */
      export abstract class I_ChangeableComponent {
        abstract onChange(callback: (value: any, player: mod.Player | null) => void): void
      }

      /**
       * Container to position subcomponents.
       * If flex is enabled in configuration, will automatically place children alongside it's main axis (determined by flex.row)
       */
      export class ContainerComponent extends Component {
        protected declare configuration: ContainerComponentConfiguration;

        constructor(config: ContainerComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          super(config, screen, parent);
        }

        protected override setDefaults(config: ContainerComponentConfigurationPartial): ContainerComponentConfiguration {
          return {
            ...config,
            ...super.setDefaults(config),
            padding: config.padding || 0
          };
        }

        protected override afterCreation(): void {
          mod.SetUIWidgetPadding(this.uiWidget, this.configuration.padding);
        }

        addChild<T extends ComponentConfigurationPartial>(configuration: T, constructor: (configuration: T, screen: Screens.Screen<Screens.ScreenConfiguration>, parent: mod.UIWidget) => Component): Component {
          // Adjust position
          if (this.configuration.flex) {
            if (this.configuration.flex.row) {
              configuration.bounds.x = this.getNextPosition();
              if (configuration.bounds.h == 0) configuration.bounds.h = this.configuration.bounds.h - this.configuration.padding * 2;
              configuration.anchor = Util.setAnchorHorizontal(configuration.anchor || mod.UIAnchor.TopLeft, (this.configuration.flex.alignItems || FlexAlign.START) == FlexAlign.START ? HorizontalAlign.Left : HorizontalAlign.Right);
            } else {
              configuration.bounds.y = this.getNextPosition();
              if (configuration.bounds.w == 0) configuration.bounds.w = this.configuration.bounds.w - this.configuration.padding * 2;
              configuration.anchor = Util.setAnchorVertical(configuration.anchor || mod.UIAnchor.TopLeft, (this.configuration.flex.alignItems || FlexAlign.START) == FlexAlign.START ? VerticalAlign.Top : VerticalAlign.Bottom);
            }
          }

          return this.buildSubcomponent(constructor(configuration, this.screen, this.uiWidget));
        }

        private getNextPosition(): number {
          if (!this.configuration.flex) return 0;

          let pos = this.configuration.padding;
          for (let i = 0; i < this.subComponents.length; i++) {
            let child = this.subComponents[i];
            pos += this.configuration.flex.row ? child.getBounds().w : child.getBounds().h;
            pos += this.configuration.flex.gap || 0;
          }

          return pos;
        }
      }

      export interface ContainerComponentConfigrationExtension {
        flex?: {
          row?: boolean,
          gap?: number
          alignItems?: FlexAlign
        }
      }
      export interface ContainerComponentConfigurationPartial extends ComponentConfigurationPartial, ContainerComponentConfigrationExtension {
        padding?: number
      }
      export interface ContainerComponentConfiguration extends ComponentConfiguration, ContainerComponentConfigrationExtension {
        padding: number
      }
      enum FlexAlign {
        START, END
      }

      /**
       * Displays a text. Can be subclassed for more complex text configuration.
       */
      export class TextComponent extends Component {
        protected declare configuration: TextComponentConfigration;

        constructor(config: TextComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          super(config, screen, parent);
        }

        protected override setDefaults(config: TextComponentConfigurationPartial): TextComponentConfigration {
          return {
            ...config,
            ...super.setDefaults(config),
            text: config.text,
            textAnchor: config.textAnchor || mod.UIAnchor.TopLeft,
            size: config.size || UI_TEXT
          }
        }

        protected override createWidget(): void {
          mod.AddUIText(this.configuration.name, RfLib.ModUtil.vec2(this.configuration.bounds.x, this.configuration.bounds.y), RfLib.ModUtil.vec2(this.configuration.bounds.w, this.configuration.bounds.h), this.configuration.anchor, this.parent, this.configuration.hidden !== true, 0, ModUtil.vec3(0, 0, 0), 0, mod.UIBgFill.None, this.configuration.text, this.configuration.size, UI_FG, 1.0, this.configuration.textAnchor);
        }

        /**
         * Updated the displayed text.
         */
        setText(text: mod.Message) {
          mod.SetUITextLabel(this.uiWidget, text);
        }
      }


      export interface TextComponentConfigurationExtension {
        text: mod.Message
        textAnchor?: mod.UIAnchor
        size?: number
      }
      export interface TextComponentConfigurationPartial extends ComponentConfigurationPartial, TextComponentConfigurationExtension { }
      export interface TextComponentConfigration extends ComponentConfiguration, TextComponentConfigurationExtension {
        textAnchor: mod.UIAnchor
        size: number
      }

      /**
       * Label to add to other components. Places text automatically in positional relation to component and is available for every component.
       */
      export class LabelComponent extends TextComponent {
        protected declare configuration: LabelComponentConfiguration;

        private forComponentBounds: RfLib.ModUtil.Bounds2D;

        constructor(configuration: LabelComponentConfiguration, screen: Screens.Screen<Screens.ScreenConfiguration>, forComponent: Component, parent?: mod.UIWidget | null) {
          super(configuration, screen, parent);

          this.forComponentBounds = forComponent.getBounds();
          this.positionFromRelative();
        }

        /**
         * Sets the position of the label based on it's relative position and the position of the component it is for
         */
        positionFromRelative() { // ToDo: Improve behaviour when anchor is not TopLeft
          switch (this.configuration.labelPosition) {
            case RelativePosition.TOP:
              this.configuration.anchor = mod.UIAnchor.BottomCenter;
              this.configuration.textAnchor = mod.UIAnchor.BottomCenter;
              this.configuration.bounds.x = 0;
              this.configuration.bounds.y = this.configuration.margin;
              break;
            case RelativePosition.RIGHT:
              this.configuration.anchor = mod.UIAnchor.CenterLeft;
              this.configuration.textAnchor = mod.UIAnchor.CenterLeft;
              this.configuration.bounds.x = this.forComponentBounds.w + this.configuration.margin;
              this.configuration.bounds.y = 0;
              break;
            case RelativePosition.BOTTOM:
              this.configuration.anchor = mod.UIAnchor.TopCenter;
              this.configuration.textAnchor = mod.UIAnchor.TopCenter;
              this.configuration.bounds.x = 0;
              this.configuration.bounds.y = this.forComponentBounds.h + this.configuration.margin;
              break;
            case RelativePosition.LEFT:
              this.configuration.anchor = mod.UIAnchor.CenterRight;
              this.configuration.textAnchor = mod.UIAnchor.CenterRight;
              this.configuration.bounds.x = this.configuration.margin;
              this.configuration.bounds.y = 0;
              break;
            default:
              this.configuration.labelPosition satisfies never;
          }
          this.updateBounds();
        }

        /*positionFromRelative() { // ToDo: Improve behaviour when anchor is not TopLeft
          switch (this.configuration.labelPosition) {
            case RelativePosition.TOP:
              this.configuration.anchor = mod.UIAnchor.BottomCenter;
              this.configuration.bounds.x = (this.forComponentBounds.x + this.forComponentBounds.w / 2) - (this.configuration.bounds.w / 2);
              this.configuration.bounds.y = this.forComponentBounds.y - this.configuration.bounds.h - this.configuration.margin;
              break;
            case RelativePosition.RIGHT:
              this.configuration.bounds.y = (this.forComponentBounds.y + this.forComponentBounds.h / 2) - this.configuration.bounds.h / 2;
              this.configuration.bounds.x = this.forComponentBounds.x + this.forComponentBounds.w + this.configuration.margin;
              break;
            case RelativePosition.BOTTOM:
              this.configuration.bounds.x = (this.forComponentBounds.x + this.forComponentBounds.w / 2) - (this.configuration.bounds.w / 2);
              this.configuration.bounds.y = this.forComponentBounds.y + this.forComponentBounds.h + this.configuration.margin;
              break;
            case RelativePosition.LEFT:
              this.configuration.bounds.y = (this.forComponentBounds.y + this.forComponentBounds.h / 2) - (this.configuration.bounds.h / 2);
              this.configuration.bounds.x = this.forComponentBounds.x - this.configuration.bounds.w - this.configuration.margin;
              break;
            default:
              this.configuration.labelPosition satisfies never;
          }
          this.updateBounds();
        }*/

        /**
         * Custom implementation of SetBounds which only sets the w and h value, then recalculates the x and y value based on the labels relative position.
         */
        override setBounds(bounds: RfLib.ModUtil.Bounds2D): void {
          this.configuration.bounds.w = bounds.w;
          this.configuration.bounds.h = bounds.h;
          this.positionFromRelative();
        }

        /**
         * Update relative position of this label. Automatically applied.
         */
        setRelativePosition(position?: RelativePosition) {
          if (position != null) this.configuration.labelPosition = position;
          this.positionFromRelative();
        }
      }
      export interface LabelComponentConfigrationCreation {
        labelsize: RfLib.ModUtil.Size2D
        text: mod.Message
        position: RelativePosition
        margin?: number
        textsize?: number
      }
      export interface LabelComponentConfigrationExtension {
        text: mod.Message
        labelPosition: RelativePosition
        margin: number
      }
      export interface LabelComponentConfiguration extends TextComponentConfigration, LabelComponentConfigrationExtension { }

      /**
       * Clickable button. Rather abstract because it always creates an empty button. Use DecoratedButton for a button with text or image.
       */
      export class ButtonComponent extends Component implements I_ClickableComponent {
        /**
         * Automatically fired when a UIWidget (Button) of the same name is clicked.
         * Should be set by calling onClick()
         */
        fire_onClick: (() => void) | undefined;

        protected override createWidget() {
          mod.AddUIButton(this.configuration.name, RfLib.ModUtil.vec2(this.configuration.bounds.x, this.configuration.bounds.y), RfLib.ModUtil.vec2(this.configuration.bounds.w, this.configuration.bounds.h), this.configuration.anchor, this.parent, true, 0, UI_BG, 0.75, mod.UIBgFill.Solid, this.configuration.enabled === true,
            UI_FG, 1.0, // Active
            UI_FG_DISABLED, 1.0, // Disabled
            UI_FG_PRESSED, 1.0, // Pressed
            UI_FG_HOVER, 1.0, // Hover
            UI_FG_FOCUS, 1.0); // Focused
        }

        protected override afterCreation() {
          this.registerForEvents();
        }

        /**
         * Bind event to click on this button.
         */
        onClick(callback: () => void) {
          this.fire_onClick = callback;
        }
      }

      /**
       * Decorated button is a button with text or image over it.
       * This is a clickable component that fires events, but is not registered itself in the eventhandler because the button inside of it is registered already.
       * Why is this a separate component? A button widget cannot be the parent of another widget, so this component instead creates a container widget containing a ButtonComponent and Text- or ImageComponent
       */
      export class DecoratedButtonComponent extends Component implements I_ClickableComponent {
        protected declare configuration: DecoratedButtonComponentConfiguration;

        constructor(config: DecoratedButtonComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          super(config, screen, parent);
        }

        protected override setDefaults(config: DecoratedButtonComponentConfigurationPartial): DecoratedButtonComponentConfiguration {
          return {
            ...config,
            ...super.setDefaults(config)
          };
        }

        private buttonComponent!: ButtonComponent;
        private textComponent: TextComponent | null = null;

        fire_onClick: (() => void) | undefined;

        protected override createSubcomponents() {
          // Add button itself
          this.buttonComponent = this.buildSubcomponent(new ButtonComponent({
            name: this.configuration.name + "_button",
            bounds: {
              x: 0,
              y: 0,
              w: this.configuration.bounds.w,
              h: this.configuration.bounds.h
            },
            enabled: this.configuration.enabled
          }, this.screen, this.uiWidget));
          this.buttonComponent.onClick(() => { if (this.fire_onClick != null) this.fire_onClick() });

          if (this.configuration.text) {
            this.textComponent = this.buildSubcomponent(new TextComponent({
              name: this.configuration.name + "_text",
              bounds: {
                x: 0,
                y: 0,
                w: this.configuration.bounds.w,
                h: this.configuration.bounds.h
              },
              text: this.configuration.text.text,
              size: UI_TEXT_LABEL,
              textAnchor: this.configuration.text.textAnchor
            }, this.screen, this.uiWidget));
          }


          if (this.configuration.image) {
            // ToDo
          }
        }

        /**
         * Bind event to click on this button.
         */
        onClick(callback: () => void) {
          this.fire_onClick = callback;
        }

        /**
         * Update text if this buttons configuration includes a text
         */
        setText(text: mod.Message) {
          if (this.textComponent) this.textComponent.setText(text);
        }
      }

      export interface DecoratedButtonComponentConfigurationExtension {
        text?: {
          text: mod.Message
          textAnchor: mod.UIAnchor
        }
        image?: {
          image: mod.UIImageType
        }
      }
      export interface DecoratedButtonComponentConfigurationPartial extends ComponentConfigurationPartial, DecoratedButtonComponentConfigurationExtension { }
      export interface DecoratedButtonComponentConfiguration extends ComponentConfiguration, DecoratedButtonComponentConfigurationExtension { }

      /**
       * Button that behaves as a checkbox (because there is not checkbox widget)
       */
      export class CheckboxButtonComponent extends Component implements I_ChangeableComponent {
        protected declare configuration: CheckboxButtonComponentConfiguration;

        private valueComponent!: TextComponent;
        private buttonComponent!: ButtonComponent;
        private checked: boolean | undefined;

        constructor(config: CheckboxButtonComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          super(config, screen, parent);
        }

        protected override setDefaults(config: CheckboxButtonComponentConfigurationPartial): CheckboxButtonComponentConfiguration {
          return {
            ...config,
            ...super.setDefaults(config),
            checked: config.checked
          }
        }

        /**
         * Fired when this checkbox' value changes
         */
        private fire_onChange: ((checked: boolean, player: mod.Player | null) => void) | null = null;

        protected override beforeCreation(): void {
          this.checked = this.configuration.checked;
        }

        protected override createSubcomponents(): void {
          this.buttonComponent = this.buildSubcomponent(new ButtonComponent({
            name: this.configuration.name + "_click",
            bounds: {
              x: 0,
              y: 0,
              w: this.configuration.bounds.w,
              h: this.configuration.bounds.h
            },
            enabled: this.configuration.enabled
          }, this.screen, this.uiWidget));

          this.buttonComponent.onClick(() => {
            this.toggle(true);
          });

          this.valueComponent = this.buildSubcomponent(new TextComponent({
            name: this.configuration.name + "_value",
            bounds: this.getValueComponentBounds(),
            text: mod.Message("rflib.ui.checkbox"),
            size: this.configuration.bounds.w - 4,
            textAnchor: mod.UIAnchor.Center,
            hidden: this.checked !== true
          }, this.screen, this.uiWidget));
        }

        private getValueComponentBounds(): RfLib.ModUtil.Bounds2D {
          return {
            x: 2,
            y: 2,
            w: this.configuration.bounds.w - 4,
            h: this.configuration.bounds.h - 4
          };
        }

        /**
         * Sets value of the checkbox without firing event.
         * @param fireEvent If true, onChange event will be fired
         */
        setValue(checked: boolean, fireEvent: boolean = false) {
          this.checked = checked;
          this.valueComponent.setHidden(!(this.checked));

          if (fireEvent && this.fire_onChange) this.fire_onChange(this.checked, this.screen.getPlayer());
        }

        /**
         * Sets new bounds which are also applied to the value component
         */
        setBounds(bounds: RfLib.ModUtil.Bounds2D): void {
          super.setBounds(bounds);
          this.valueComponent.setBounds(this.getValueComponentBounds());
        }

        /**
         * Toggle the value between true and false
         * @param fireEvent If true, onChange event will be fired
         */
        toggle(fireEvent: boolean = false) {
          this.setValue(this.checked === true ? false : true, fireEvent);
        }

        /**
         * Wether the value is currently true or false
         */
        isChecked(): boolean {
          return this.checked === true;
        }

        /**
         * Change event which is fired when the checkbox is changed
         */
        public onChange(callback: (checked: boolean, player: mod.Player | null) => void) {
          this.fire_onChange = callback;
        }
      }
      export interface CheckboxButtonComponentConfigurationExtension {
        checked: boolean
      }
      export interface CheckboxButtonComponentConfigurationPartial extends ComponentConfigurationPartial, CheckboxButtonComponentConfigurationExtension { }
      export interface CheckboxButtonComponentConfiguration extends ComponentConfiguration, CheckboxButtonComponentConfigurationExtension { }

      export class NumberInputComponent extends Component implements I_ChangeableComponent {
        protected declare configuration: NumberInputComponentConfiguration;
        protected value: number | undefined;

        protected valueComponent!: TextComponent;
        protected increaseComponent!: DecoratedButtonComponent;
        protected decreaseComponent!: DecoratedButtonComponent;

        constructor(config: NumberInputComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          super(config, screen, parent);
        }

        protected override setDefaults(config: NumberInputComponentConfigurationPartial): NumberInputComponentConfiguration {
          return {
            ...config,
            ...super.setDefaults(config),
            displayType: config.displayType || NumberInputComponentDisplayType.ABOVE
          }
        }

        protected override beforeCreation(): void {
          this.value = this.configuration.initialValue;
        }

        /**
         * Set value, respecting bounds. onChange event is fired if value is different.
         * @param fireEvent If true, onChange event will be fired
         */
        setValue(value: number, fireEvent: boolean = false) {
          if (this.configuration.upperLimit != null && value > this.configuration.upperLimit) {
            if (this.configuration.loop === true) {
              let limit = 50;
              while (value > this.configuration.upperLimit) {
                value -= this.configuration.upperLimit + 1;

                limit--;
                if (limit <= 0) {
                  value = this.configuration.upperLimit;
                  break;
                }
              }
            } else {
              value = this.configuration.upperLimit;
            }
          }
          if (this.configuration.lowerLimit != null && value < this.configuration.lowerLimit) {
            if (this.configuration.loop === true) {
              let limit = 50;
              while (value < this.configuration.lowerLimit) {
                value += (this.configuration.upperLimit || 0) + 1;

                limit--;
                if (limit <= 0) {
                  value = this.configuration.lowerLimit;
                  break;
                }
              }
            } else {
              value = this.configuration.lowerLimit;
            }
          }
          if (this.value === value) {
            return;
          }

          this.value = value;
          this.updateText();
          if (fireEvent && this.fire_onChange) this.fire_onChange(this.value, this.screen.getPlayer());
        }

        protected override afterCreation(): void {
          this.updateText();
        }

        /**
         * Change value by the given amount and fire onChange event
         * @param fireEvent If true, onChange event will be fired
         */
        changeValue(amount: number = 1, fireEvent: boolean = false) {
          this.setValue((this.value || 0) + amount, fireEvent);
        }

        /**
         * Reset value to the initial value provided with the configuration
         * @param fireEvent If true, onChange event will be fired
         */
        resetValue(fireEvent: boolean = false) {
          this.setValue(this.configuration.initialValue || 0, fireEvent);
        }

        /**
         * Get current value
         */
        getValue(): number | undefined {
          return this.value;
        }

        /**
           * Called when decrease button is clicked
           */
        protected increase(): void {
          this.changeValue(1, true);
        }
        /**
           * Called when increase button is clicked
           */
        protected decrease(): void {
          this.changeValue(-1, true);
        }

        protected updateText(): void {
          this.valueComponent.setText(mod.Message("rflib.replaceOnly", this.value || 0));
        }

        protected override createSubcomponents(): void {
          this.valueComponent = this.buildSubcomponent(new TextComponent({
            name: this.configuration.name + "_value",
            bounds: this.getValueBounds(),
            text: mod.Message("rflib.ui.button.subtract"),
            size: this.configuration.bounds.h,
            textAnchor: mod.UIAnchor.Center
          }, this.screen, this.uiWidget));

          this.decreaseComponent = this.buildSubcomponent(new DecoratedButtonComponent({
            name: this.configuration.name + "_subtract",
            bounds: this.getSubtractButtonBounds(),
            text: {
              text: mod.Message("rflib.ui.button.subtract"),
              textAnchor: mod.UIAnchor.Center
            },
            enabled: this.configuration.enabled
          }, this.screen, this.uiWidget));
          this.decreaseComponent.onClick(() => this.decrease());

          this.increaseComponent = this.buildSubcomponent(new DecoratedButtonComponent({
            name: this.configuration.name + "_add",
            bounds: this.getAddButtonBounds(),
            text: {
              text: mod.Message("rflib.ui.button.add"),
              textAnchor: mod.UIAnchor.Center
            },
            enabled: this.configuration.enabled
          }, this.screen, this.uiWidget));
          this.increaseComponent.onClick(() => this.increase());
        }

        /**
         * Fired when this inputs value changes
         */
        protected fire_onChange: ((value: number, player: mod.Player | null) => void) | null = null;

        /**
         * Change event which is fired when the value is changed
         */
        onChange(callback: (value: number, player: mod.Player | null) => void): void {
          this.fire_onChange = callback;
        }

        /**
         * Sets new bounds which are also applied to the subcomponents
         */
        setBounds(bounds: RfLib.ModUtil.Bounds2D): void {
          super.setBounds(bounds);
          this.valueComponent.setBounds(this.getValueBounds());
          this.decreaseComponent.setBounds(this.getSubtractButtonBounds());
          this.increaseComponent.setBounds(this.getAddButtonBounds());
        }
        /**
         * Creates adjusted bounds for add button
         */
        private getAddButtonBounds(): RfLib.ModUtil.Bounds2D {
          switch (this.configuration.displayType) {
            case NumberInputComponentDisplayType.ABOVE:
              return {
                x: this.configuration.bounds.w * 0.6,
                y: 0,
                w: this.configuration.bounds.w * 0.4,
                h: this.configuration.bounds.h * 0.4
              };
            case NumberInputComponentDisplayType.BELOW:
              return {
                x: this.configuration.bounds.w * 0.6,
                y: this.configuration.bounds.h * 0.6,
                w: this.configuration.bounds.w * 0.4,
                h: this.configuration.bounds.h * 0.4
              };
            case NumberInputComponentDisplayType.LEFT_RIGHT:
              return {
                x: this.configuration.bounds.w - (UI_TEXT_LABEL + 4),
                y: 0,
                w: UI_TEXT_LABEL,
                h: this.configuration.bounds.h
              };
          }
        }

        /**
         * Creates adjusted bounds for subtract button
         */
        private getSubtractButtonBounds(): RfLib.ModUtil.Bounds2D {
          switch (this.configuration.displayType) {
            case NumberInputComponentDisplayType.ABOVE:
              return {
                x: 0,
                y: 0,
                w: this.configuration.bounds.w * 0.4,
                h: this.configuration.bounds.h * 0.4
              };
            case NumberInputComponentDisplayType.BELOW:
              return {
                x: 0,
                y: this.configuration.bounds.h * 0.6,
                w: this.configuration.bounds.w * 0.4,
                h: this.configuration.bounds.h * 0.4
              };
            case NumberInputComponentDisplayType.LEFT_RIGHT:
              return {
                x: 0,
                y: 0,
                w: UI_TEXT_LABEL,
                h: this.configuration.bounds.h
              };
          }
        }

        /**
         * Creates adjusted bounds for value
         */
        private getValueBounds(): RfLib.ModUtil.Bounds2D {
          switch (this.configuration.displayType) {
            case NumberInputComponentDisplayType.ABOVE:
              return {
                x: 0,
                y: this.configuration.bounds.h * 0.4,
                w: this.configuration.bounds.w,
                h: this.configuration.bounds.h * 0.6
              };
            case NumberInputComponentDisplayType.BELOW:
              return {
                x: 0,
                y: 0,
                w: this.configuration.bounds.w,
                h: this.configuration.bounds.h * 0.6
              };
            case NumberInputComponentDisplayType.LEFT_RIGHT:
              return {
                x: UI_TEXT_LABEL,
                y: 0,
                w: this.configuration.bounds.w - ((UI_TEXT_LABEL) * 2),
                h: this.configuration.bounds.h
              };
          }
        }
      }
      export interface NumberInputComponentConfigurationExtension {
        displayType?: NumberInputComponentDisplayType
        initialValue?: number
        upperLimit?: number
        lowerLimit?: number
        loop?: boolean
      }
      export interface NumberInputComponentConfigurationPartial extends ComponentConfigurationPartial, NumberInputComponentConfigurationExtension { }
      export interface NumberInputComponentConfiguration extends ComponentConfiguration, NumberInputComponentConfigurationExtension {
        displayType: NumberInputComponentDisplayType
      }
      export enum NumberInputComponentDisplayType {
        ABOVE,
        BELOW,
        LEFT_RIGHT
      }

      /**
       * A enum value input, which can be increased or decreased by buttons. Textinput is currently not supported by bf.
       * Values must be added to strings.json with prefix enumvalue.
       */
      export class EnumInputComponent extends NumberInputComponent {
        declare protected configuration: EnumInputComponentConfiguration;

        constructor(config: EnumInputComponentConfigurationPartial, screen: Screens.Screen<Screens.ScreenConfiguration>, parent?: mod.UIWidget | null) {
          super(config, screen, parent);
        }

        protected override setDefaults(config: EnumInputComponentConfigurationPartial): EnumInputComponentConfiguration {
          return {
            ...config,
            ...super.setDefaults(config)
          }
        }

        protected override beforeCreation(): void {
          this.value = this.configuration.initialValue;
          this.configuration.lowerLimit = 0;
          this.configuration.upperLimit = this.configuration.options.length - 1;
        }

        protected override updateText(): void {
          this.valueComponent.setText(mod.Message("enumvalue." + this.configuration.options[this.value || 0]));
        }
      }
      export interface EnumInputComponentConfigurationExtension extends NumberInputComponentConfigurationExtension {
        options: string[]
      }
      export interface EnumInputComponentConfigurationPartial extends NumberInputComponentConfigurationPartial, EnumInputComponentConfigurationExtension { }
      export interface EnumInputComponentConfiguration extends NumberInputComponentConfiguration, EnumInputComponentConfigurationExtension {
        displayType: NumberInputComponentDisplayType
      }
    }



    export namespace Screens {
      /**
       * Base class for UI screens that can be opened and closed.
       */
      export class Screen<T extends ScreenConfiguration> {
        protected configuration: T;
        protected isOpen: boolean = false;
        protected player: mod.Player | null;
        protected rootWidget!: mod.UIWidget;

        protected openCondition?: () => boolean;

        constructor(configuration: T, player: mod.Player | null) {
          this.configuration = configuration;
          this.player = player;

          this.setDefaults();
          this.createRootWidget();
        }

        protected createRootWidget() {
          if (this.player != null) {
            mod.AddUIContainer(this.configuration.name + RfLib.UI_PREFIX_SEPARATOR + mod.GetObjId(this.player), RfLib.ModUtil.vec2(this.configuration.bounds?.x || 0, this.configuration.bounds?.y || 0), RfLib.ModUtil.vec2(this.configuration.bounds?.w || UI_SCREEN_WIDTH, this.configuration.bounds?.h || UI_SCREEN_WIDTH), this.configuration.anchor, this.player);
            this.rootWidget = mod.FindUIWidgetWithName(this.configuration.name + RfLib.UI_PREFIX_SEPARATOR + mod.GetObjId(this.player));
          } else {
            mod.AddUIContainer(this.configuration.name, RfLib.ModUtil.vec2(this.configuration.bounds?.x || 0, this.configuration.bounds?.y || 0), RfLib.ModUtil.vec2(this.configuration.bounds?.w || UI_SCREEN_WIDTH, this.configuration.bounds?.h || UI_SCREEN_WIDTH), this.configuration.anchor);
            this.rootWidget = mod.FindUIWidgetWithName(this.configuration.name);
          }
          mod.SetUIWidgetBgFill(this.rootWidget, mod.UIBgFill.None);

          if (this.configuration.padding != null) mod.SetUIWidgetPadding(this.rootWidget, this.configuration.padding);
        }

        protected setDefaults() {
          if (this.configuration.bounds == null) {
            this.configuration.bounds = {
              x: 0,
              y: 0,
              w: UI_SCREEN_WIDTH,
              h: UI_SCREEN_HEIGHT
            }
          }
        }

        /**
         * Set condition for opening screen. Screen will not open if condition returns false
         */
        setOpenCondition(cond?: () => boolean) {
          this.openCondition = cond;
        }

        /**
         * Name of screen
         */
        getName() {
          return this.configuration.name;
        }

        /**
         * Root widget which should hold all other widgets inside of components on this screen
         */
        getRoot() {
          return this.rootWidget;
        }

        /**
         * Player this screen is for
         */
        getPlayer() {
          return this.player;
        }

        /**
         * Returns the inner size of this screen, which is it's size minus the padding
         */
        innerSize(): RfLib.ModUtil.Size2D {
          return {
            w: (this.configuration.bounds?.w || 0) - (this.configuration.padding || 0) * 2,
            h: (this.configuration.bounds?.h || 0) - (this.configuration.padding || 0) * 2,
          }
        }

        /**
         * Opens this screen if it is currently closed
         */
        open() {
          if (this.isOpen) return;
          if (this.onOpen()) {
            this.isOpen = true;
            mod.SetUIWidgetVisible(this.rootWidget, true);
          }
        }

        /**
         * Closes this screen if it is currently open
         */
        close() {
          if (!this.isOpen) return;
          if (this.onClose()) {
            this.isOpen = false;
            mod.SetUIWidgetVisible(this.rootWidget, false);
          }
        }

        /**
         * Called when this screen opens. Opening is prevented if this function returns false.
         */
        protected onOpen(): boolean {
          return this.openCondition == null || this.openCondition();
        }

        /**
         * Called when this screen closes. Closing is prevented if this function returns false.
         */
        protected onClose(): boolean {
          return true;
        }
      }
      export interface ScreenConfiguration {
        name: string,
        bounds?: ModUtil.Bounds2D,
        anchor: mod.UIAnchor
        padding?: number
      }

      /**
       * Screen taking up the entire display (minus margins)
       */
      export class FullmenuScreen extends Screen<FullmenuScreenConfiguration> {
        constructor(configuration: FullmenuScreenConfiguration, player: mod.Player) {
          super(configuration, player);

          // Title
          new Components.TextComponent({
            name: UI_PREFIX_TITLE + UI_PREFIX_SEPARATOR + this.configuration.name,
            bounds: {
              x: 0,
              y: 0,
              w: 800,
              h: UI_TEXT_TITLE
            },
            text: this.configuration.title,
            size: UI_TEXT_TITLE
          }, this, this.rootWidget);

          // Close button
          new Components.DecoratedButtonComponent({
            enabled: true,
            anchor: mod.UIAnchor.TopRight,
            name: UI_PREFIX_CLOSE + UI_PREFIX_SEPARATOR + this.configuration.name,
            bounds: {
              x: 0,
              y: 0,
              w: 140,
              h: 50
            },
            text: {
              text: mod.Message("rflib.ui.close"),
              textAnchor: mod.UIAnchor.Center
            }
          }, this, this.rootWidget).onClick(() => this.close());
        }

        protected override createRootWidget() {
          super.createRootWidget();

          mod.SetUIWidgetBgColor(this.rootWidget, UI_MENU_BG);
          mod.SetUIWidgetBgAlpha(this.rootWidget, UI_MENU_BG_ALPHA);
          mod.SetUIWidgetBgFill(this.rootWidget, mod.UIBgFill.Solid);
        }

        protected override setDefaults() {
          if (this.configuration.bounds == null) {
            this.configuration.bounds = {
              x: UI_SCREEN_MARGIN,
              y: UI_SCREEN_MARGIN,
              w: UI_SCREEN_WIDTH - UI_SCREEN_MARGIN * 2,
              h: UI_SCREEN_HEIGHT - UI_SCREEN_MARGIN * 2
            }
          }

          if (this.configuration.padding == null) this.configuration.padding = UI_SCREEN_PADDING;
        }

        protected override onOpen(): boolean {
          if (!super.onOpen()) return false;

          mod.EnableUIInputMode(true, this.player!);
          return true;
        }

        protected override onClose(): boolean {
          mod.EnableUIInputMode(false, this.player!);
          return true;
        }
      }
      interface FullmenuScreenConfiguration extends ScreenConfiguration {
        title: mod.Message
      }
    }



    export namespace Util {

      /**
       * Updates widget position and size based on provided bounds
       */
      export function positionWidget(widget: mod.UIWidget, bounds: RfLib.ModUtil.Bounds2D) {
        mod.SetUIWidgetPosition(widget, RfLib.ModUtil.vec2(bounds.x, bounds.y));
        mod.SetUIWidgetSize(widget, RfLib.ModUtil.vec2(bounds.w, bounds.h));
      }

      export function createAnchor(vertical: VerticalAlign, horizontal: HorizontalAlign): mod.UIAnchor {
        // Stupid implementation because mod objects behave weird and not even mod.GreaterThanEqualTo works with them
        switch (vertical) {
          case VerticalAlign.Bottom:
            switch (horizontal) {
              case HorizontalAlign.Center:
                return mod.UIAnchor.BottomCenter;
              case HorizontalAlign.Left:
                return mod.UIAnchor.BottomLeft;
              case HorizontalAlign.Right:
                return mod.UIAnchor.BottomRight;
            }
          case VerticalAlign.Middle:
            switch (horizontal) {
              case HorizontalAlign.Center:
                return mod.UIAnchor.Center;
              case HorizontalAlign.Left:
                return mod.UIAnchor.CenterLeft;
              case HorizontalAlign.Right:
                return mod.UIAnchor.CenterRight;
            }
          case VerticalAlign.Top:
            switch (horizontal) {
              case HorizontalAlign.Center:
                return mod.UIAnchor.TopCenter;
              case HorizontalAlign.Left:
                return mod.UIAnchor.TopLeft;
              case HorizontalAlign.Right:
                return mod.UIAnchor.TopRight;
            }
        }
      }

      /**
       * Returns the vertical alignment of the given anchor
       */
      export function getAnchorVertical(anchor: mod.UIAnchor): VerticalAlign {
        // Stupid implementation because mod objects behave weird and not even mod.GreaterThanEqualTo works with them
        if (mod.Equals(anchor, mod.UIAnchor.BottomCenter) || mod.Equals(anchor, mod.UIAnchor.BottomLeft) || mod.Equals(anchor, mod.UIAnchor.BottomRight)) return VerticalAlign.Bottom;
        if (mod.Equals(anchor, mod.UIAnchor.Center) || mod.Equals(anchor, mod.UIAnchor.CenterLeft) || mod.Equals(anchor, mod.UIAnchor.CenterRight)) return VerticalAlign.Middle;
        return VerticalAlign.Top;
      }

      /**
       * Sets the vertical alignment on an anchor while preserving the horizontal alignment
       */
      export function setAnchorVertical(anchor: mod.UIAnchor, align: VerticalAlign): mod.UIAnchor {
        if (getAnchorVertical(anchor) == align) return anchor;
        return createAnchor(align, getAnchorHorizontal(anchor));
      }

      /**
       * Returns the horizontal alignment of the given anchor
       */
      export function getAnchorHorizontal(anchor: mod.UIAnchor): HorizontalAlign {
        // Stupid implementation because mod objects behave weird and not even mod.GreaterThanEqualTo works with them
        if (mod.Equals(anchor, mod.UIAnchor.BottomCenter) || mod.Equals(anchor, mod.UIAnchor.Center) || mod.Equals(anchor, mod.UIAnchor.TopCenter)) return HorizontalAlign.Center;
        if (mod.Equals(anchor, mod.UIAnchor.BottomLeft) || mod.Equals(anchor, mod.UIAnchor.CenterLeft) || mod.Equals(anchor, mod.UIAnchor.TopLeft)) return HorizontalAlign.Left;
        return HorizontalAlign.Right;
      }

      /**
       * Sets the horizotnal alignment on an anchor while preserving the vertical alignment
       */
      export function setAnchorHorizontal(anchor: mod.UIAnchor, align: HorizontalAlign): mod.UIAnchor {
        if (getAnchorHorizontal(anchor) == align) return anchor;
        return createAnchor(getAnchorVertical(anchor), align);
      }
    }
  }
}

// #endregion Rf-Lib
// ########################################################################################

// #region Main

namespace Debug {
  /** Spawns the maximum amount of ally vehicles on mission start, meaning all spawners try to create a vehicle */
  export var SpawnMaxAllyVehicles = false;
  export var ForceSpawnEnemyVehicles = false;

  export var Objectives = {
    skipConquerHoldConquer: false
  }

  export var EnemyBehaviour = {
    preventTargeting: false
  }

  export var Log = {
    EnemyBehaviour: "ENEMY_BEHAVIOUR",
    EnemySpawning: "ENEMY_SPAWNING",
    PopulationGeneration: "POPULATION_GENERATION",
    ReinforcmentGeneration: "REINFORCMENT_GENERATION",
  }
}

namespace NodeList {

  /*
  Note on node slots:
  - 1 to 9: Special nodes
  - 10 to 19: Ally transport vehicles spawner
  - 20 to 29: Ally light vehicle spawner
  - 30 to 39: Ally heavy vehicle spawner
  - 40 to 49: Ally air vehicle spawner
  - 101 to 120: Global enemy spawns
  - 121 to 130: Enemy infantry reinforcement spawner
  - 131 to 140: Enemy vehicle reinforcement spawner
  - 1000 to 9999: Objectives
    - The first to number are one objective, so objectives have IDs 1000, 1100, 1200, ..., 2000, 2100, ...
    - The remaining two numbers are AI nodes for the objectives
      - 01 to 60 are AISpawners
      - 61 to 70 are VehicleSpawners for Ground Vehicles
      - 71 to 80 are waypoints for ground vehicles
      - 81 to 99 are reserved for future appliance
  */

  export const NODE_OPEN_SETUP = 1;

  export const NODE_ALLY_VEHICLE_TRANSPORT_START = 10;
  export const NODE_ALLY_VEHICLE_TRANSPORT_END = 13;
  export const NODE_ALLY_VEHICLE_LIGHT_START = 20;
  export const NODE_ALLY_VEHICLE_LIGHT_END = 21;
  export const NODE_ALLY_VEHICLE_HEAVY_START = 30;
  export const NODE_ALLY_VEHICLE_HEAVY_END = 31;
  export const NODE_ALLY_VEHICLE_HELI_START = 40;
  export const NODE_ALLY_VEHICLE_HELI_END = 41;
  export const NODE_ALLY_VEHICLE_PLANE_START = 45;
  export const NODE_ALLY_VEHICLE_PLANE_END = 46;

  export const NODE_ENEMY_INFANTRY_SPAWNER = 101;
  export const NODE_ENEMY_CREW_SPAWNER = 102;

  export const NODE_REINFORCMENT_INFANTRY_SPAWNER_START = 121;
  export const NODE_REINFORCMENT_INFANTRY_SPAWNER_END = 130;
  export const NODE_REINFORCMENT_VEHICLE_SPAWNER_START = 131;
  export const NODE_REINFORCMENT_VEHICLE_SPAWNER_END = 140;

  export const NODE_OBJECTIVE_RESERVE_START = 1000;
  export const NODE_OBJECTIVE_RESERVE_END = 9999;
}

namespace Util {
  export function doForAllHumanPlayers(func: (player: mod.Player) => void): void {

    for (let i = 0; i < mod.CountOf(mod.AllPlayers()); i++) {
      let player = mod.ValueInArray(mod.AllPlayers(), i);

      // Ignore AI
      if (!mod.IsPlayerValid(player) || mod.GetSoldierState(player, mod.SoldierStateBool.IsAISoldier)) continue;

      func(player);
    }
  }
}

// Predeclaration for usage before full declaration
namespace AI {
  export namespace Enemy {
    export enum Aggressivity {
      DEFENSIVE, NEUTRAL, OFFENSIVE, RUSHER
    }
  }
}


namespace Objectives {
  export interface ReinforcementSpawner {
    infantrySpawners: { [key: number]: GenericSpawner }
    vehicleSpawners: { [key: number]: GenericSpawner }
  }
  export interface ObjectiveSite {
    used?: boolean // Set turing runtime if objectivesite is used to generate an objective

    pos: mod.Vector
    infantrySpawners: { [key: number]: InfantrySpawner }
    vehicleSpawners: { [key: number]: GenericSpawner }
    vehiclePaths: { [key: number]: VehiclePath }
    size: ObjectiveSize

    /** Numbers should be from 1 to 10 and are matched to the actual reinforcement spawner IDs */
    preventReinforcementSpawners?: number[]

    objectiveTypeWhitelist?: ObjectiveType[]
    objectiveTypeBlacklist?: ObjectiveType[]
  }
  export interface InfantrySpawner {
    type: AISpawnerType
    pos: mod.Vector,
    maxCount?: number
    patrolTarget?: boolean
  }
  export interface GenericSpawner {
    pos: mod.Vector
  }
  export interface VehiclePath {
    weight: number,
    points: mod.Vector[]
  }
  export enum AISpawnerType {
    CENTRAL,
    ENTRANCE,
    OUTSIDE,
    FORTIFIED,
    LOOKOUT
  }
  export enum ObjectiveSize {
    SMALL, MEDIUM, LARGE
  }

  interface ReinforcementConfiguration {
    maxDirections: number,
    infantryCount?: number
    vehicles: {
      lightCount?: number
      allowedLight?: mod.VehicleList[]
      heavyCount?: number
      heliCount?: number
      planeCount?: number
      allowedHelis?: mod.VehicleList[]
    },
    classWeights?: {
      [key in RfLib.ModUtil.SoldierClass]: number
    }
  }

  export interface SpawnTypeConfiguration {
    patrolChance: number,
    defenseDistance: number,
    classWeights: { [key in RfLib.ModUtil.SoldierClass]: number },
    aggroWeights: { [key in AI.Enemy.Aggressivity]: number }
  }
  export const SpawnTypeConfiguration: { [key in AISpawnerType]: SpawnTypeConfiguration } = {
    [AISpawnerType.CENTRAL]: {
      patrolChance: 65,
      defenseDistance: 15,
      classWeights: {
        [RfLib.ModUtil.SoldierClass.Assault]: 0.8,
        [RfLib.ModUtil.SoldierClass.Engineer]: 0.5,
        [RfLib.ModUtil.SoldierClass.Support]: 1.0,
        [RfLib.ModUtil.SoldierClass.Recon]: 0.1
      },
      aggroWeights: {
        [AI.Enemy.Aggressivity.DEFENSIVE]: 0.75,
        [AI.Enemy.Aggressivity.NEUTRAL]: 0.75,
        [AI.Enemy.Aggressivity.OFFENSIVE]: 1.0,
        [AI.Enemy.Aggressivity.RUSHER]: 0.25
      }
    },
    [AISpawnerType.ENTRANCE]: {
      patrolChance: 25,
      defenseDistance: 5,
      classWeights: {
        [RfLib.ModUtil.SoldierClass.Assault]: 1.0,
        [RfLib.ModUtil.SoldierClass.Engineer]: 0.7,
        [RfLib.ModUtil.SoldierClass.Support]: 0.3,
        [RfLib.ModUtil.SoldierClass.Recon]: 0.1
      },
      aggroWeights: {
        [AI.Enemy.Aggressivity.DEFENSIVE]: 0.75,
        [AI.Enemy.Aggressivity.NEUTRAL]: 1.0,
        [AI.Enemy.Aggressivity.OFFENSIVE]: 0.75,
        [AI.Enemy.Aggressivity.RUSHER]: 0.25
      }
    },
    [AISpawnerType.FORTIFIED]: {
      patrolChance: 0,
      defenseDistance: 2,
      classWeights: {
        [RfLib.ModUtil.SoldierClass.Assault]: 1.0,
        [RfLib.ModUtil.SoldierClass.Engineer]: 0.5,
        [RfLib.ModUtil.SoldierClass.Support]: 0.1,
        [RfLib.ModUtil.SoldierClass.Recon]: 0.2
      },
      aggroWeights: {
        [AI.Enemy.Aggressivity.DEFENSIVE]: 1.0,
        [AI.Enemy.Aggressivity.NEUTRAL]: 0.1,
        [AI.Enemy.Aggressivity.OFFENSIVE]: 0,
        [AI.Enemy.Aggressivity.RUSHER]: 0
      }
    },
    [AISpawnerType.LOOKOUT]: {
      patrolChance: 5,
      defenseDistance: 5,
      classWeights: {
        [RfLib.ModUtil.SoldierClass.Assault]: 0.05,
        [RfLib.ModUtil.SoldierClass.Engineer]: 0.4,
        [RfLib.ModUtil.SoldierClass.Support]: 0.1,
        [RfLib.ModUtil.SoldierClass.Recon]: 1.0
      },
      aggroWeights: {
        [AI.Enemy.Aggressivity.DEFENSIVE]: 1.0,
        [AI.Enemy.Aggressivity.NEUTRAL]: 0.2,
        [AI.Enemy.Aggressivity.OFFENSIVE]: 0,
        [AI.Enemy.Aggressivity.RUSHER]: 0
      }
    },
    [AISpawnerType.OUTSIDE]: {
      patrolChance: 90,
      defenseDistance: 25,
      classWeights: {
        [RfLib.ModUtil.SoldierClass.Assault]: 1.0,
        [RfLib.ModUtil.SoldierClass.Engineer]: 0.8,
        [RfLib.ModUtil.SoldierClass.Support]: 0.2,
        [RfLib.ModUtil.SoldierClass.Recon]: 0.6
      },
      aggroWeights: {
        [AI.Enemy.Aggressivity.DEFENSIVE]: 0.1,
        [AI.Enemy.Aggressivity.NEUTRAL]: 0.25,
        [AI.Enemy.Aggressivity.OFFENSIVE]: 1.0,
        [AI.Enemy.Aggressivity.RUSHER]: 0.4
      }
    }
  }

  /**
   * Potential sites where objectives can be placed.
   * These are generated from spatial maps with util/generateObjectives.js
   */
  const ObjectiveSites: { [key: number]: ObjectiveSite } = { 1000: { pos: RfLib.ModUtil.vec3(-493.125, 137.242, 58.0733), size: 1, infantrySpawners: { 1001: { type: 1, pos: RfLib.ModUtil.vec3(-543.4254, 137.264644, 55.37864), patrolTarget: true, maxCount: 3 }, 1002: { type: 1, pos: RfLib.ModUtil.vec3(-540.9147, 137.455333, 75.9936), patrolTarget: true, maxCount: 3 }, 1003: { type: 1, pos: RfLib.ModUtil.vec3(-449.1902, 139.38298, 75.1703), patrolTarget: true, maxCount: 3 }, 1004: { type: 1, pos: RfLib.ModUtil.vec3(-449.2268, 137.964739, 62.45038), patrolTarget: true, maxCount: 3 }, 1005: { type: 1, pos: RfLib.ModUtil.vec3(-468.1371, 138.140697, 27.8904), patrolTarget: true, maxCount: 3 }, 1006: { type: 1, pos: RfLib.ModUtil.vec3(-482.9592, 137.923607, 25.7111), patrolTarget: true, maxCount: 3 }, 1007: { type: 1, pos: RfLib.ModUtil.vec3(-447.5621, 137.2999978, 6.752), patrolTarget: true, maxCount: 3 }, 1020: { type: 0, pos: RfLib.ModUtil.vec3(-477.5249, 137.427357, 39.4874), patrolTarget: true, maxCount: 4 }, 1021: { type: 0, pos: RfLib.ModUtil.vec3(-460.3371, 137.786829, 66.26239), patrolTarget: true, maxCount: 4 }, 1022: { type: 0, pos: RfLib.ModUtil.vec3(-487.27063, 137.048312, 76.0189), patrolTarget: true, maxCount: 4 }, 1023: { type: 0, pos: RfLib.ModUtil.vec3(-511.9152, 137.06481, 74.674), patrolTarget: true, maxCount: 4 }, 1024: { type: 0, pos: RfLib.ModUtil.vec3(-506.2184, 137.713873, 42.8018), patrolTarget: true, maxCount: 4 }, 1025: { type: 0, pos: RfLib.ModUtil.vec3(-530.064, 137.648562, 48.0569), patrolTarget: true, maxCount: 4 }, 1026: { type: 0, pos: RfLib.ModUtil.vec3(-543.0048, 137.673121, 45.3842), patrolTarget: true, maxCount: 4 }, 1027: { type: 0, pos: RfLib.ModUtil.vec3(-532.4133, 137.990703, 65.44043), patrolTarget: true, maxCount: 4 }, 1028: { type: 0, pos: RfLib.ModUtil.vec3(-529.0422, 137.89825, 73.899), patrolTarget: true, maxCount: 4 }, 1029: { type: 0, pos: RfLib.ModUtil.vec3(-516.7398, 136.9528, 62.69497), patrolTarget: true, maxCount: 4 }, 1030: { type: 0, pos: RfLib.ModUtil.vec3(-489.89519, 136.713634, 62.03391), patrolTarget: true, maxCount: 4 }, 1040: { type: 2, pos: RfLib.ModUtil.vec3(-466.3905, 138.047709, -11.1971), patrolTarget: true, maxCount: 2 }, 1041: { type: 2, pos: RfLib.ModUtil.vec3(-545.5533, 139.493, -1.5018), patrolTarget: true, maxCount: 2 }, 1042: { type: 2, pos: RfLib.ModUtil.vec3(-548.3184, 137.891366, 86.5309), patrolTarget: true, maxCount: 2 }, 1043: { type: 2, pos: RfLib.ModUtil.vec3(-431.3357, 135.63446, 43.4648), patrolTarget: true, maxCount: 2 }, 1044: { type: 2, pos: RfLib.ModUtil.vec3(-455.3197, 142.68742, 92.8456), patrolTarget: true, maxCount: 2 }, 1045: { type: 2, pos: RfLib.ModUtil.vec3(-419.2504, 135.42416, 11.7082), patrolTarget: true, maxCount: 2 } }, vehicleSpawners: { 1061: { pos: RfLib.ModUtil.vec3(-499.01604, 138.4046, 76.1241) }, 1062: { pos: RfLib.ModUtil.vec3(-498.73721, 138.59507, 43.015) }, 1063: { pos: RfLib.ModUtil.vec3(-468.8859, 140.02296, 76.2589) }, 1064: { pos: RfLib.ModUtil.vec3(-476.0888, 140.02296, 27.7025) }, 1065: { pos: RfLib.ModUtil.vec3(-543.6777, 138.10876, 66.38193) } }, vehiclePaths: { 1071: { weight: 1, points: [RfLib.ModUtil.vec3(-554.24341, 137.44884, 66.595168), RfLib.ModUtil.vec3(-498.9143, 138.50751, 67.63379), RfLib.ModUtil.vec3(-431.1948, 139.724645, 70.34698), RfLib.ModUtil.vec3(-403.7888, 136.176895, 27.28852), RfLib.ModUtil.vec3(-393.3588, 136.298375, 1.39452), RfLib.ModUtil.vec3(-451.5062, 140.416185, -6.37858), RfLib.ModUtil.vec3(-480.5746, 138.519035, 1.53212), RfLib.ModUtil.vec3(-494.7295, 139.169395, -9.93678), RfLib.ModUtil.vec3(-538.8669, 139.546675, -7.65148), RfLib.ModUtil.vec3(-571.5511, 143.366185, 18.76272)] } } }, 1100: { pos: RfLib.ModUtil.vec3(-377.935, 135.214, -80.3907), size: 2, infantrySpawners: { 1101: { type: 0, pos: RfLib.ModUtil.vec3(-403.1138, 134.03663, -58.3936), patrolTarget: true, maxCount: 4 }, 1102: { type: 0, pos: RfLib.ModUtil.vec3(-383.83393, 134.03663, -57.8427), patrolTarget: true, maxCount: 3 }, 1103: { type: 0, pos: RfLib.ModUtil.vec3(-374.11023, 134.03663, -84.49882), patrolTarget: true, maxCount: 4 }, 1104: { type: 0, pos: RfLib.ModUtil.vec3(-355.7165, 134.03663, -76.25193), patrolTarget: true, maxCount: 2 }, 1105: { type: 0, pos: RfLib.ModUtil.vec3(-344.5607, 134.03663, -89.39494), patrolTarget: true, maxCount: 4 }, 1106: { type: 0, pos: RfLib.ModUtil.vec3(-368.07456, 134.03663, -101.3428), patrolTarget: true, maxCount: 3 }, 1107: { type: 0, pos: RfLib.ModUtil.vec3(-378.244937, 134.20544, -39.28), patrolTarget: true, maxCount: 3 }, 1111: { type: 0, pos: RfLib.ModUtil.vec3(-402.6227, 134.06546, -86.74295), patrolTarget: true, maxCount: 3 }, 1112: { type: 0, pos: RfLib.ModUtil.vec3(-396.0456, 134.06546, -92.2289), patrolTarget: true, maxCount: 2 }, 1113: { type: 0, pos: RfLib.ModUtil.vec3(-398.3026, 134.763469, -83.68783), patrolTarget: true, maxCount: 2 }, 1114: { type: 0, pos: RfLib.ModUtil.vec3(-398.3026, 138.97316, -89.09988), patrolTarget: true, maxCount: 2 }, 1115: { type: 0, pos: RfLib.ModUtil.vec3(-399.7956, 138.97316, -94.241), patrolTarget: true, maxCount: 4 }, 1116: { type: 0, pos: RfLib.ModUtil.vec3(-397.3352, 142.87428, -89.0958), patrolTarget: true, maxCount: 2 }, 1117: { type: 0, pos: RfLib.ModUtil.vec3(-405.4947, 142.87428, -89.0958), patrolTarget: true, maxCount: 4 }, 1118: { type: 0, pos: RfLib.ModUtil.vec3(-402.9267, 146.7739, -89.0958), patrolTarget: true, maxCount: 4 }, 1119: { type: 0, pos: RfLib.ModUtil.vec3(-392.4676, 146.7739, -87.06473), patrolTarget: true, maxCount: 4 }, 1120: { type: 0, pos: RfLib.ModUtil.vec3(-360.9059, 139.1761, -41.7495), patrolTarget: true, maxCount: 4 }, 1121: { type: 0, pos: RfLib.ModUtil.vec3(-360.9059, 139.1761, -52.5751), patrolTarget: true, maxCount: 4 }, 1122: { type: 0, pos: RfLib.ModUtil.vec3(-360.4956, 139.1761, -60.1079), patrolTarget: true, maxCount: 4 }, 1123: { type: 0, pos: RfLib.ModUtil.vec3(-360.4956, 134.18277, -60.1079), patrolTarget: true, maxCount: 4 }, 1124: { type: 0, pos: RfLib.ModUtil.vec3(-360.4956, 134.18277, -53.1304), patrolTarget: true, maxCount: 4 }, 1125: { type: 0, pos: RfLib.ModUtil.vec3(-352.7993, 134.18277, -51.1748), patrolTarget: true, maxCount: 3 }, 1126: { type: 0, pos: RfLib.ModUtil.vec3(-361.7155, 134.375438, -43.2105), patrolTarget: true, maxCount: 3 }, 1131: { type: 1, pos: RfLib.ModUtil.vec3(-411.9648, 134.375438, -50.1487), patrolTarget: true, maxCount: 1 }, 1132: { type: 1, pos: RfLib.ModUtil.vec3(-413.2443, 134.375438, -58.0575), patrolTarget: true, maxCount: 2 }, 1133: { type: 1, pos: RfLib.ModUtil.vec3(-385.35144, 134.375438, -35.9033), patrolTarget: true, maxCount: 1 }, 1134: { type: 1, pos: RfLib.ModUtil.vec3(-327.51, 133.70745, -35.9033), patrolTarget: true, maxCount: 1 }, 1135: { type: 1, pos: RfLib.ModUtil.vec3(-334.3109, 133.70745, -84.54295), patrolTarget: true, maxCount: 2 }, 1136: { type: 1, pos: RfLib.ModUtil.vec3(-335.8441, 133.70745, -96.0581), patrolTarget: true, maxCount: 2 }, 1137: { type: 1, pos: RfLib.ModUtil.vec3(-399.1012, 133.70745, -108.9096), patrolTarget: true, maxCount: 1 }, 1141: { type: 2, pos: RfLib.ModUtil.vec3(-377.664736, 133.70745, -119.4328), patrolTarget: true, maxCount: 1 }, 1142: { type: 2, pos: RfLib.ModUtil.vec3(-424.178, 133.70745, -78.40584), patrolTarget: true, maxCount: 2 }, 1143: { type: 2, pos: RfLib.ModUtil.vec3(-404.556, 135.842189, -15.8461), patrolTarget: true, maxCount: 2 }, 1144: { type: 2, pos: RfLib.ModUtil.vec3(-356.1232, 134.259868, -19.7996), patrolTarget: true, maxCount: 1 }, 1145: { type: 2, pos: RfLib.ModUtil.vec3(-356.1232, 134.259868, -19.7996), patrolTarget: true, maxCount: 1 }, 1146: { type: 4, pos: RfLib.ModUtil.vec3(-397.8236, 146.8342, -81.83456), patrolTarget: true, maxCount: 2 }, 1147: { type: 4, pos: RfLib.ModUtil.vec3(-412.4473, 146.8342, -88.32229), patrolTarget: true, maxCount: 1 }, 1148: { type: 4, pos: RfLib.ModUtil.vec3(-401.8325, 146.8342, -94.6775), patrolTarget: true, maxCount: 1 }, 1149: { type: 4, pos: RfLib.ModUtil.vec3(-396.9612, 142.97596, -94.6775), patrolTarget: true, maxCount: 1 }, 1150: { type: 4, pos: RfLib.ModUtil.vec3(-403.4024, 142.97596, -82.36951), patrolTarget: true, maxCount: 1 }, 1151: { type: 4, pos: RfLib.ModUtil.vec3(-403.4024, 138.88072, -82.36951), patrolTarget: true, maxCount: 2 }, 1152: { type: 4, pos: RfLib.ModUtil.vec3(-386.999, 142.72836, -88.46619), patrolTarget: true, maxCount: 1 }, 1153: { type: 4, pos: RfLib.ModUtil.vec3(-389.0976, 138.93981, -84.41595), patrolTarget: true, maxCount: 1 }, 1154: { type: 4, pos: RfLib.ModUtil.vec3(-364.5628, 139.33021, -52.0119), patrolTarget: true, maxCount: 2 }, 1155: { type: 4, pos: RfLib.ModUtil.vec3(-362.572, 139.33021, -38.3522), patrolTarget: true, maxCount: 3 }, 1156: { type: 4, pos: RfLib.ModUtil.vec3(-360.1864, 139.33021, -66.0131), patrolTarget: true, maxCount: 1 } }, vehicleSpawners: { 1161: { pos: RfLib.ModUtil.vec3(-383.00558, 136.107082, -80.023063) }, 1162: { pos: RfLib.ModUtil.vec3(-374.54871, 135.610179, -68.6566) }, 1163: { pos: RfLib.ModUtil.vec3(-408.5036, 135.610179, -54.9825) }, 1164: { pos: RfLib.ModUtil.vec3(-378.756999, 135.610179, -43.7097) }, 1165: { pos: RfLib.ModUtil.vec3(-331.7038, 134.828136, -90.134) }, 1166: { pos: RfLib.ModUtil.vec3(-365.0044, 135.1476243, -95.086) }, 1167: { pos: RfLib.ModUtil.vec3(-403.4175, 135.1690629, -64.7922) } }, vehiclePaths: {} }, 1200: { pos: RfLib.ModUtil.vec3(-289.91, 134.821, -115.706), size: 1, infantrySpawners: { 1201: { type: 0, pos: RfLib.ModUtil.vec3(-291.74887, 119.6027, -116.400115), patrolTarget: true, maxCount: 4 }, 1202: { type: 0, pos: RfLib.ModUtil.vec3(-305.277, 119.6027, -121.71024), patrolTarget: true, maxCount: 4 }, 1203: { type: 0, pos: RfLib.ModUtil.vec3(-283.80481, 119.6027, -126.5197), patrolTarget: true, maxCount: 2 }, 1204: { type: 0, pos: RfLib.ModUtil.vec3(-273.46, 119.6027, -122.81755), patrolTarget: true, maxCount: 2 }, 1205: { type: 0, pos: RfLib.ModUtil.vec3(-273.5861, 119.6027, -114.743964), patrolTarget: true, maxCount: 4 }, 1206: { type: 0, pos: RfLib.ModUtil.vec3(-264.4696, 119.6027, -122.93711), patrolTarget: true, maxCount: 4 }, 1207: { type: 0, pos: RfLib.ModUtil.vec3(-271.0572, 119.6027, -99.8934), patrolTarget: true, maxCount: 2 }, 1208: { type: 0, pos: RfLib.ModUtil.vec3(-266.9299, 119.6969, -92.7511), patrolTarget: true, maxCount: 3 }, 1209: { type: 0, pos: RfLib.ModUtil.vec3(-263.361, 119.5809, -96.9402), patrolTarget: true, maxCount: 4 }, 1210: { type: 0, pos: RfLib.ModUtil.vec3(-265.5523, 124.8089, -95.3335), patrolTarget: true, maxCount: 4 }, 1211: { type: 0, pos: RfLib.ModUtil.vec3(-279.4205, 119.6792, -97.1124), patrolTarget: true, maxCount: 4 }, 1212: { type: 0, pos: RfLib.ModUtil.vec3(-287.51397, 119.6792, -102.1271), patrolTarget: true, maxCount: 4 }, 1213: { type: 0, pos: RfLib.ModUtil.vec3(-297.27975, 119.6792, -98.5036), patrolTarget: true, maxCount: 2 }, 1214: { type: 0, pos: RfLib.ModUtil.vec3(-305.137, 119.6792, -104.6143), patrolTarget: true, maxCount: 2 }, 1221: { type: 1, pos: RfLib.ModUtil.vec3(-311.6263, 119.7157, -95.9368), maxCount: 2 }, 1222: { type: 1, pos: RfLib.ModUtil.vec3(-288.6864, 119.7157, -88.6812), maxCount: 2 }, 1223: { type: 1, pos: RfLib.ModUtil.vec3(-280.8388, 119.7157, -88.6812), maxCount: 2 }, 1224: { type: 1, pos: RfLib.ModUtil.vec3(-269.3526, 119.7157, -88.8722), maxCount: 2 }, 1225: { type: 1, pos: RfLib.ModUtil.vec3(-258.1429, 119.7157, -120.76842), maxCount: 2 }, 1226: { type: 1, pos: RfLib.ModUtil.vec3(-299.57028, 119.7157, -131.1882), patrolTarget: true, maxCount: 4 }, 1227: { type: 1, pos: RfLib.ModUtil.vec3(-301.1227, 119.7157, -111.79295), maxCount: 2 }, 1231: { type: 2, pos: RfLib.ModUtil.vec3(-322.7704, 119.7157, -101.1288), patrolTarget: true, maxCount: 2 }, 1232: { type: 2, pos: RfLib.ModUtil.vec3(-309.8632, 120.0884, -73.6195), patrolTarget: true, maxCount: 1 }, 1233: { type: 2, pos: RfLib.ModUtil.vec3(-273.6629, 120.0884, -70.286), patrolTarget: true, maxCount: 2 }, 1234: { type: 2, pos: RfLib.ModUtil.vec3(-256.2396, 120.0884, -82.1894), patrolTarget: true, maxCount: 2 }, 1235: { type: 2, pos: RfLib.ModUtil.vec3(-249.3582, 120.0884, -136.1736), patrolTarget: true, maxCount: 2 }, 1241: { type: 3, pos: RfLib.ModUtil.vec3(-277.8513, 119.7563, -126.246), maxCount: 1 }, 1242: { type: 3, pos: RfLib.ModUtil.vec3(-265.7957, 119.7563, -109.4526), maxCount: 1 }, 1243: { type: 3, pos: RfLib.ModUtil.vec3(-292.12967, 119.7563, -92.7329), maxCount: 1 }, 1244: { type: 3, pos: RfLib.ModUtil.vec3(-302.5025, 119.7563, -92.7329), maxCount: 1 }, 1245: { type: 3, pos: RfLib.ModUtil.vec3(-307.9966, 119.7563, -92.7329), maxCount: 1 }, 1246: { type: 3, pos: RfLib.ModUtil.vec3(-276.8553, 124.93707, -128.5382), maxCount: 1 }, 1251: { type: 4, pos: RfLib.ModUtil.vec3(-271.3118, 124.8781, -94.3056), patrolTarget: true, maxCount: 2 }, 1252: { type: 4, pos: RfLib.ModUtil.vec3(-271.3118, 124.8781, -121.64233), patrolTarget: true, maxCount: 2 }, 1253: { type: 4, pos: RfLib.ModUtil.vec3(-276.971, 129.92508, -128.9338), maxCount: 2 }, 1254: { type: 4, pos: RfLib.ModUtil.vec3(-309.1615, 129.92508, -91.9377), maxCount: 2 }, 1255: { type: 4, pos: RfLib.ModUtil.vec3(-263.7519, 129.92508, -93.4296), maxCount: 2 } }, vehicleSpawners: { 1261: { pos: RfLib.ModUtil.vec3(-286.66223, 120.6937, -116.234152) }, 1262: { pos: RfLib.ModUtil.vec3(-305.1126, 120.6937, -117.33269) }, 1263: { pos: RfLib.ModUtil.vec3(-304.0646, 120.6937, -129.0261) } }, vehiclePaths: {} }, 1300: { pos: RfLib.ModUtil.vec3(-283.24, 134.478, -46.9477), size: 0, infantrySpawners: { 1301: { type: 0, pos: RfLib.ModUtil.vec3(-284.190745, 133.535312, -51.96496), patrolTarget: true, maxCount: 6 }, 1302: { type: 0, pos: RfLib.ModUtil.vec3(-284.190745, 133.535312, -41.93074), patrolTarget: true, maxCount: 6 }, 1303: { type: 0, pos: RfLib.ModUtil.vec3(-297.6442, 133.825794, -46.293651), patrolTarget: true, maxCount: 2 }, 1304: { type: 0, pos: RfLib.ModUtil.vec3(-300.648, 133.825794, -53.0335), patrolTarget: true, maxCount: 2 }, 1305: { type: 0, pos: RfLib.ModUtil.vec3(-303.4118, 133.795841, -45.4487), patrolTarget: true, maxCount: 2 }, 1306: { type: 0, pos: RfLib.ModUtil.vec3(-302.373, 137.72539, -44.7275), patrolTarget: true, maxCount: 4 }, 1307: { type: 0, pos: RfLib.ModUtil.vec3(-299.6044, 137.72539, -50.2024), patrolTarget: true, maxCount: 3 }, 1308: { type: 0, pos: RfLib.ModUtil.vec3(-298.5146, 141.74424, -50.2024), patrolTarget: true, maxCount: 2 }, 1311: { type: 1, pos: RfLib.ModUtil.vec3(-278.79301, 133.722232, -57.1715), patrolTarget: true, maxCount: 2 }, 1312: { type: 1, pos: RfLib.ModUtil.vec3(-298.5567, 133.801685, -59.0134), patrolTarget: true, maxCount: 2 }, 1313: { type: 1, pos: RfLib.ModUtil.vec3(-308.9491, 133.705905, -48.03241), patrolTarget: true, maxCount: 2 }, 1314: { type: 1, pos: RfLib.ModUtil.vec3(-289.92787, 133.705905, -37.84793), patrolTarget: true, maxCount: 2 }, 1321: { type: 2, pos: RfLib.ModUtil.vec3(-287.29148, 133.705905, -19.6758), patrolTarget: true, maxCount: 2 }, 1322: { type: 2, pos: RfLib.ModUtil.vec3(-264.6944, 133.16764, -28.4831), patrolTarget: true, maxCount: 1 }, 1323: { type: 2, pos: RfLib.ModUtil.vec3(-254.9922, 134.103687, -39.45364), patrolTarget: true, maxCount: 2 }, 1324: { type: 2, pos: RfLib.ModUtil.vec3(-259.1005, 134.103687, -66.4759), patrolTarget: true, maxCount: 1 }, 1325: { type: 2, pos: RfLib.ModUtil.vec3(-284.062968, 134.103687, -66.4759), patrolTarget: true, maxCount: 2 }, 1331: { type: 3, pos: RfLib.ModUtil.vec3(-295.966, 133.823551, -55.18189), maxCount: 1 }, 1332: { type: 3, pos: RfLib.ModUtil.vec3(-298.8784, 137.79222, -47.0248332), maxCount: 1 }, 1341: { type: 4, pos: RfLib.ModUtil.vec3(-304.014, 141.75698, -43.23777), maxCount: 2 }, 1342: { type: 4, pos: RfLib.ModUtil.vec3(-304.014, 141.75698, -54.14174), maxCount: 2 }, 1343: { type: 4, pos: RfLib.ModUtil.vec3(-293.8524, 141.75698, -44.03222), maxCount: 2 } }, vehicleSpawners: { 1361: { pos: RfLib.ModUtil.vec3(-288.5334, 135.117069, -51.89352) } }, vehiclePaths: {} }, 1400: { pos: RfLib.ModUtil.vec3(-226.046, 127.7, 53.1693), size: 0, infantrySpawners: { 1401: { type: 0, pos: RfLib.ModUtil.vec3(-219.71382, 126.707011, 52.0266), patrolTarget: true, maxCount: 4 }, 1402: { type: 0, pos: RfLib.ModUtil.vec3(-226.787134, 126.707011, 55.68006), patrolTarget: true, maxCount: 3 }, 1403: { type: 0, pos: RfLib.ModUtil.vec3(-231.52124, 126.707011, 55.73178), patrolTarget: true, maxCount: 3 }, 1404: { type: 0, pos: RfLib.ModUtil.vec3(-228.82329, 126.707011, 49.24622), patrolTarget: true, maxCount: 4 }, 1405: { type: 0, pos: RfLib.ModUtil.vec3(-230.17746, 130.75572, 48.98331), patrolTarget: true, maxCount: 4 }, 1406: { type: 0, pos: RfLib.ModUtil.vec3(-228.52052, 130.79489, 53.688648), patrolTarget: true, maxCount: 4 }, 1407: { type: 0, pos: RfLib.ModUtil.vec3(-225.23466, 130.79489, 48.55479), patrolTarget: true, maxCount: 2 }, 1408: { type: 0, pos: RfLib.ModUtil.vec3(-231.15446, 130.79489, 54.090752), patrolTarget: true, maxCount: 2 }, 1409: { type: 0, pos: RfLib.ModUtil.vec3(-221.77397, 130.79489, 57.88495), patrolTarget: true, maxCount: 2 }, 1410: { type: 0, pos: RfLib.ModUtil.vec3(-228.12132, 134.80985, 53.678234), patrolTarget: true, maxCount: 4 }, 1421: { type: 1, pos: RfLib.ModUtil.vec3(-217.0838, 126.69667, 55.29493), patrolTarget: true, maxCount: 2 }, 1422: { type: 1, pos: RfLib.ModUtil.vec3(-217.162, 126.50029, 50.31598), patrolTarget: true, maxCount: 2 }, 1423: { type: 1, pos: RfLib.ModUtil.vec3(-238.1079, 126.781596, 47.37984), patrolTarget: true, maxCount: 2 }, 1424: { type: 1, pos: RfLib.ModUtil.vec3(-238.1079, 126.781596, 55.74228), patrolTarget: true, maxCount: 2 }, 1431: { type: 2, pos: RfLib.ModUtil.vec3(-247.4129, 126.781596, 47.84903), patrolTarget: true, maxCount: 2 }, 1432: { type: 2, pos: RfLib.ModUtil.vec3(-233.07386, 126.59043, 72.7281), patrolTarget: true, maxCount: 1 }, 1433: { type: 2, pos: RfLib.ModUtil.vec3(-208.8056, 126.01197, 33.1633), patrolTarget: true, maxCount: 2 }, 1441: { type: 3, pos: RfLib.ModUtil.vec3(-224.26197, 126.802982, 46.99399), patrolTarget: true, maxCount: 1 }, 1442: { type: 3, pos: RfLib.ModUtil.vec3(-230.44128, 126.802982, 52.973965), patrolTarget: true, maxCount: 1 }, 1443: { type: 3, pos: RfLib.ModUtil.vec3(-227.000865, 130.73635, 56.65613), patrolTarget: true, maxCount: 2 }, 1451: { type: 4, pos: RfLib.ModUtil.vec3(-230.59803, 135.00594, 57.60568), maxCount: 2 }, 1452: { type: 4, pos: RfLib.ModUtil.vec3(-232.07469, 134.82952, 48.33637), maxCount: 2 }, 1453: { type: 4, pos: RfLib.ModUtil.vec3(-223.59034, 134.82952, 53.769604), maxCount: 2 }, 1454: { type: 4, pos: RfLib.ModUtil.vec3(-222.62536, 130.78026, 53.1970634), patrolTarget: true, maxCount: 1 }, 1455: { type: 4, pos: RfLib.ModUtil.vec3(-232.32847, 130.78026, 58.41424), patrolTarget: true, maxCount: 1 }, 1456: { type: 4, pos: RfLib.ModUtil.vec3(-232.613, 130.78026, 47.79368), patrolTarget: true, maxCount: 1 } }, vehicleSpawners: { 1461: { pos: RfLib.ModUtil.vec3(-212.1955, 127.061313, 51.82122) } }, vehiclePaths: {} }, 1500: { pos: RfLib.ModUtil.vec3(-173.994, 125.769, 51.6385), size: 1, infantrySpawners: { 1501: { type: 0, pos: RfLib.ModUtil.vec3(-167.54947, 125.7419538, 60.77863), patrolTarget: true, maxCount: 4 }, 1502: { type: 0, pos: RfLib.ModUtil.vec3(-161.6889, 125.7419538, 41.5436), patrolTarget: true, maxCount: 4 }, 1503: { type: 0, pos: RfLib.ModUtil.vec3(-181.93016, 125.447215, 46.91264), patrolTarget: true, maxCount: 6 }, 1504: { type: 0, pos: RfLib.ModUtil.vec3(-178.89779, 125.8612928, 62.8715), patrolTarget: true, maxCount: 3 }, 1505: { type: 0, pos: RfLib.ModUtil.vec3(-179.54696, 130.7405, 60.57097), patrolTarget: true, maxCount: 3 }, 1506: { type: 0, pos: RfLib.ModUtil.vec3(-173.184303, 130.75766, 39.7073), patrolTarget: true, maxCount: 4 }, 1507: { type: 0, pos: RfLib.ModUtil.vec3(-172.22296, 125.8649396, 37.4304), patrolTarget: true, maxCount: 3 }, 1508: { type: 0, pos: RfLib.ModUtil.vec3(-171.69761, 126.632686, 44.24061), patrolTarget: true, maxCount: 4 }, 1509: { type: 0, pos: RfLib.ModUtil.vec3(-180.16329, 125.241847, 33.3484), patrolTarget: true, maxCount: 3 }, 1511: { type: 1, pos: RfLib.ModUtil.vec3(-189.7762, 125.241847, 45.06061), patrolTarget: true, maxCount: 3 }, 1512: { type: 1, pos: RfLib.ModUtil.vec3(-189.6171, 125.241847, 71.8633), patrolTarget: true, maxCount: 1 }, 1513: { type: 1, pos: RfLib.ModUtil.vec3(-157.6717, 125.573039, 72.2543), maxCount: 1 }, 1514: { type: 1, pos: RfLib.ModUtil.vec3(-164.48034, 125.522517, 26.3007), patrolTarget: true, maxCount: 2 }, 1515: { type: 1, pos: RfLib.ModUtil.vec3(-179.35276, 125.522517, 25.7668), maxCount: 1 }, 1521: { type: 2, pos: RfLib.ModUtil.vec3(-181.67163, 125.522517, 16.555), patrolTarget: true, maxCount: 1 }, 1522: { type: 2, pos: RfLib.ModUtil.vec3(-196.2541, 125.522517, 54.38193), patrolTarget: true, maxCount: 2 }, 1523: { type: 2, pos: RfLib.ModUtil.vec3(-206.3371, 125.97494, 33.4572), patrolTarget: true, maxCount: 2 }, 1524: { type: 2, pos: RfLib.ModUtil.vec3(-145.6861, 125.168117, 17.536), patrolTarget: true, maxCount: 3 }, 1531: { type: 3, pos: RfLib.ModUtil.vec3(-167.92114, 125.95901, 34.0348), maxCount: 1 }, 1532: { type: 3, pos: RfLib.ModUtil.vec3(-170.13266, 130.59635, 39.6133), maxCount: 1 }, 1533: { type: 3, pos: RfLib.ModUtil.vec3(-173.170117, 130.59635, 45.28162), maxCount: 1 }, 1536: { type: 4, pos: RfLib.ModUtil.vec3(-175.99377, 138.6303, 46.35102), maxCount: 2 }, 1537: { type: 4, pos: RfLib.ModUtil.vec3(-175.99377, 138.6303, 38.5564), maxCount: 2 }, 1538: { type: 4, pos: RfLib.ModUtil.vec3(-166.46116, 138.6303, 39.3595), maxCount: 1 }, 1539: { type: 4, pos: RfLib.ModUtil.vec3(-166.33929, 138.6303, 44.14418), maxCount: 1 }, 1540: { type: 4, pos: RfLib.ModUtil.vec3(-164.22136, 134.75504, 40.0514), patrolTarget: true, maxCount: 2 }, 1541: { type: 4, pos: RfLib.ModUtil.vec3(-173.9578977, 134.75504, 35.822), patrolTarget: true, maxCount: 2 }, 1542: { type: 4, pos: RfLib.ModUtil.vec3(-176.22622, 134.75504, 44.23674), maxCount: 1 }, 1543: { type: 4, pos: RfLib.ModUtil.vec3(-176.50975, 130.87747, 41.0879), patrolTarget: true, maxCount: 1 }, 1544: { type: 4, pos: RfLib.ModUtil.vec3(-175.14338, 130.87747, 34.1559), patrolTarget: true, maxCount: 3 }, 1545: { type: 4, pos: RfLib.ModUtil.vec3(-165.95985, 130.87747, 44.03294), maxCount: 1 }, 1546: { type: 4, pos: RfLib.ModUtil.vec3(-172.76771, 130.60042, 56.5718), patrolTarget: true, maxCount: 2 }, 1547: { type: 4, pos: RfLib.ModUtil.vec3(-172.07834, 130.60042, 63.5077), patrolTarget: true, maxCount: 2 }, 1548: { type: 4, pos: RfLib.ModUtil.vec3(-178.71022, 130.60042, 68.2944), patrolTarget: true, maxCount: 1 }, 1549: { type: 4, pos: RfLib.ModUtil.vec3(-184.5587, 130.60042, 56.61702), patrolTarget: true, maxCount: 2 }, 1550: { type: 4, pos: RfLib.ModUtil.vec3(-183.86958, 134.63437, 57.01532), patrolTarget: true, maxCount: 2 }, 1551: { type: 4, pos: RfLib.ModUtil.vec3(-177.90617, 134.63437, 57.01532), patrolTarget: true, maxCount: 2 }, 1552: { type: 4, pos: RfLib.ModUtil.vec3(-172.30777, 134.63437, 61.46159), maxCount: 3 }, 1553: { type: 4, pos: RfLib.ModUtil.vec3(-182.6275, 134.63437, 66.6437), maxCount: 1 }, 1554: { type: 4, pos: RfLib.ModUtil.vec3(-178.67407, 138.6137, 66.6172), patrolTarget: true, maxCount: 2 }, 1555: { type: 4, pos: RfLib.ModUtil.vec3(-178.13907, 139.0023, 61.23226), patrolTarget: true, maxCount: 2 }, 1556: { type: 4, pos: RfLib.ModUtil.vec3(-182.55421, 139.0023, 60.09898), patrolTarget: true, maxCount: 2 }, 1557: { type: 4, pos: RfLib.ModUtil.vec3(-182.55421, 139.0023, 60.09898), patrolTarget: true, maxCount: 2 } }, vehicleSpawners: { 1561: { pos: RfLib.ModUtil.vec3(-183.18877, 126.765277, 42.86152) }, 1562: { pos: RfLib.ModUtil.vec3(-183.82584, 126.765277, 32.9349) }, 1563: { pos: RfLib.ModUtil.vec3(-165.34527, 127.1095, 63.9828) }, 1564: { pos: RfLib.ModUtil.vec3(-188.454, 127.1095, 49.91651) } }, vehiclePaths: {} }, 1600: { pos: RfLib.ModUtil.vec3(-172.82, 125.8, 126.21), size: 0, infantrySpawners: { 1601: { type: 0, pos: RfLib.ModUtil.vec3(-174.88677, 124.64722, 129.39338), patrolTarget: true, maxCount: 6 }, 1602: { type: 0, pos: RfLib.ModUtil.vec3(-168.61903, 124.64722, 125.385415), patrolTarget: true, maxCount: 6 }, 1611: { type: 1, pos: RfLib.ModUtil.vec3(-161.0725, 124.64722, 124.44796), patrolTarget: true, maxCount: 2 }, 1612: { type: 1, pos: RfLib.ModUtil.vec3(-182.48231, 124.64722, 135.34924), patrolTarget: true, maxCount: 1 }, 1613: { type: 1, pos: RfLib.ModUtil.vec3(-183.7328, 124.64722, 120.2828), patrolTarget: true, maxCount: 2 }, 1621: { type: 2, pos: RfLib.ModUtil.vec3(-207.1115, 124.895848, 114.8947), patrolTarget: true, maxCount: 2 }, 1622: { type: 2, pos: RfLib.ModUtil.vec3(-189.3513, 126.023167, 107.182), patrolTarget: true, maxCount: 2 }, 1623: { type: 2, pos: RfLib.ModUtil.vec3(-159.1456, 124.993687, 110.9706), patrolTarget: true, maxCount: 2 }, 1624: { type: 2, pos: RfLib.ModUtil.vec3(-154.3119, 126.193166, 131.31693), patrolTarget: true, maxCount: 2 }, 1631: { type: 3, pos: RfLib.ModUtil.vec3(-162.98794, 124.993199, 138.199), maxCount: 1 }, 1632: { type: 3, pos: RfLib.ModUtil.vec3(-166.72974, 124.993199, 113.1742), maxCount: 1 }, 1633: { type: 3, pos: RfLib.ModUtil.vec3(-173.709603, 124.993199, 136.5735), maxCount: 1 }, 1641: { type: 4, pos: RfLib.ModUtil.vec3(-220.0093, 130.99182, 131.73879), patrolTarget: true, maxCount: 2 }, 1642: { type: 4, pos: RfLib.ModUtil.vec3(-211.106, 130.82676, 141.1215), patrolTarget: true, maxCount: 2 }, 1643: { type: 4, pos: RfLib.ModUtil.vec3(-193.9883, 138.6504, 170.5931), patrolTarget: true, maxCount: 2 } }, vehicleSpawners: { 1661: { pos: RfLib.ModUtil.vec3(-178.30623, 126.460355, 125.925029) }, 1662: { pos: RfLib.ModUtil.vec3(-165.2253, 126.460355, 128.56732) }, 1663: { pos: RfLib.ModUtil.vec3(-186.4609, 127.15153, 138.0707) }, 1664: { pos: RfLib.ModUtil.vec3(-198.0183, 126.229581, 113.0342) } }, vehiclePaths: {} }, 1700: { pos: RfLib.ModUtil.vec3(-144.574, 125.251, -58.6562), size: 0, infantrySpawners: { 1701: { type: 0, pos: RfLib.ModUtil.vec3(-150.74439, 125.250961853, -53.82061), patrolTarget: true, maxCount: 4 }, 1702: { type: 0, pos: RfLib.ModUtil.vec3(-144.272639, 125.250961853, -50.80368), patrolTarget: true, maxCount: 4 }, 1703: { type: 0, pos: RfLib.ModUtil.vec3(-145.551478, 125.250961853, -68.47302), patrolTarget: true, maxCount: 3 }, 1711: { type: 1, pos: RfLib.ModUtil.vec3(-144.802012, 125.086823, -79.7125), patrolTarget: true, maxCount: 1 }, 1712: { type: 1, pos: RfLib.ModUtil.vec3(-149.59365, 125.086823, -77.6841), maxCount: 2 }, 1713: { type: 1, pos: RfLib.ModUtil.vec3(-155.6654, 125.086823, -79.9472), maxCount: 1 }, 1714: { type: 1, pos: RfLib.ModUtil.vec3(-163.4047, 125.086823, -49.98988), maxCount: 2 }, 1715: { type: 1, pos: RfLib.ModUtil.vec3(-163.5794, 125.086823, -57.3004), patrolTarget: true, maxCount: 1 }, 1716: { type: 1, pos: RfLib.ModUtil.vec3(-149.56568, 125.086823, -39.3918), patrolTarget: true, maxCount: 2 }, 1721: { type: 2, pos: RfLib.ModUtil.vec3(-152.58421, 125.506867, -22.1516), patrolTarget: true, maxCount: 2 }, 1722: { type: 2, pos: RfLib.ModUtil.vec3(-127.0154, 124.802758, -18.5273), patrolTarget: true, maxCount: 1 }, 1723: { type: 2, pos: RfLib.ModUtil.vec3(-123.1712, 125.2317129, -51.81737), patrolTarget: true, maxCount: 2 }, 1724: { type: 2, pos: RfLib.ModUtil.vec3(-126.9305, 125.2317129, -89.7444), patrolTarget: true, maxCount: 2 }, 1725: { type: 2, pos: RfLib.ModUtil.vec3(-146.41717, 125.2317129, -95.8091), patrolTarget: true, maxCount: 2 }, 1731: { type: 3, pos: RfLib.ModUtil.vec3(-134.0031, 125.096306, -76.1578), maxCount: 1 }, 1732: { type: 3, pos: RfLib.ModUtil.vec3(-134.2751, 125.096306, -70.8264), maxCount: 1 }, 1733: { type: 3, pos: RfLib.ModUtil.vec3(-136.60855, 125.096306, -58.159637), maxCount: 1 }, 1734: { type: 3, pos: RfLib.ModUtil.vec3(-134.2172, 125.096306, -41.4273), maxCount: 1 }, 1735: { type: 3, pos: RfLib.ModUtil.vec3(-156.9911, 125.096306, -39.9867), maxCount: 1 }, 1736: { type: 3, pos: RfLib.ModUtil.vec3(-150.36025, 125.331513, -64.67803), maxCount: 1 }, 1737: { type: 3, pos: RfLib.ModUtil.vec3(-159.9368, 125.084862, -67.75755), maxCount: 1 }, 1741: { type: 4, pos: RfLib.ModUtil.vec3(-161.2368, 135.5017, -77.8637), patrolTarget: true, maxCount: 2 }, 1742: { type: 4, pos: RfLib.ModUtil.vec3(-160.749, 135.5017, -40.3018), patrolTarget: true, maxCount: 2 }, 1743: { type: 4, pos: RfLib.ModUtil.vec3(-133.5476, 135.5017, -39.5553), patrolTarget: true, maxCount: 2 }, 1744: { type: 4, pos: RfLib.ModUtil.vec3(-138.33509, 135.5017, -68.24614), maxCount: 3 }, 1745: { type: 4, pos: RfLib.ModUtil.vec3(-123.3482, 135.5017, -67.0525), patrolTarget: true, maxCount: 1 }, 1746: { type: 4, pos: RfLib.ModUtil.vec3(-123.3482, 130.51353, -57.4721), patrolTarget: true, maxCount: 1 }, 1747: { type: 4, pos: RfLib.ModUtil.vec3(-126.1936, 134.03217, -82.0247), patrolTarget: true, maxCount: 1 }, 1748: { type: 4, pos: RfLib.ModUtil.vec3(-126.1135, 133.93806, -38.2389), maxCount: 1 } }, vehicleSpawners: { 1761: { pos: RfLib.ModUtil.vec3(-146.60931, 126.70956, -32.3753) }, 1762: { pos: RfLib.ModUtil.vec3(-168.4158, 126.70956, -53.06797) }, 1763: { pos: RfLib.ModUtil.vec3(-165.2196, 126.70956, -83.4835) }, 1764: { pos: RfLib.ModUtil.vec3(-147.20594, 126.70956, -73.768) }, 1765: { pos: RfLib.ModUtil.vec3(-148.97978, 126.70956, -48.4866) } }, vehiclePaths: {} }, 1800: { pos: RfLib.ModUtil.vec3(-85.6154, 125.226, -95.5913), size: 2, infantrySpawners: { 1801: { type: 0, pos: RfLib.ModUtil.vec3(-91.17485, 125.396387, -122.093), patrolTarget: true, maxCount: 4 }, 1802: { type: 0, pos: RfLib.ModUtil.vec3(-68.1276, 125.396387, -111.9301), patrolTarget: true, maxCount: 4 }, 1803: { type: 0, pos: RfLib.ModUtil.vec3(-83.29683, 125.396387, -96.89722), patrolTarget: true, maxCount: 4 }, 1804: { type: 0, pos: RfLib.ModUtil.vec3(-89.27244, 125.396387, -82.6196), patrolTarget: true, maxCount: 3 }, 1805: { type: 0, pos: RfLib.ModUtil.vec3(-101.5, 125.396387, -71.5809), patrolTarget: true, maxCount: 3 }, 1806: { type: 0, pos: RfLib.ModUtil.vec3(-78.09665, 125.396387, -73.7862), patrolTarget: true, maxCount: 4 }, 1807: { type: 0, pos: RfLib.ModUtil.vec3(-74.3555, 125.396387, -141.5826), patrolTarget: true, maxCount: 4 }, 1808: { type: 0, pos: RfLib.ModUtil.vec3(-90.79159, 125.34437, -142.6368), patrolTarget: true, maxCount: 4 }, 1809: { type: 0, pos: RfLib.ModUtil.vec3(-107.6926, 125.34437, -141.2313), patrolTarget: true, maxCount: 3 }, 1810: { type: 0, pos: RfLib.ModUtil.vec3(-68.3112, 125.2148229, -135.8867), patrolTarget: true, maxCount: 2 }, 1811: { type: 1, pos: RfLib.ModUtil.vec3(-109.7403, 125.34437, -102.93058), patrolTarget: true, maxCount: 2 }, 1812: { type: 1, pos: RfLib.ModUtil.vec3(-108.6811, 125.34437, -90.65298), maxCount: 1 }, 1813: { type: 1, pos: RfLib.ModUtil.vec3(-107.4873, 125.34437, -77.3343), maxCount: 2 }, 1814: { type: 1, pos: RfLib.ModUtil.vec3(-62.7339, 125.34437, -85.5691), patrolTarget: true, maxCount: 2 }, 1815: { type: 1, pos: RfLib.ModUtil.vec3(-62.7339, 125.11326, -108.0703), patrolTarget: true, maxCount: 3 }, 1816: { type: 1, pos: RfLib.ModUtil.vec3(-59.8194, 125.11326, -122.4336), maxCount: 1 }, 1817: { type: 1, pos: RfLib.ModUtil.vec3(-58.6406, 125.11326, -146.347), patrolTarget: true, maxCount: 2 }, 1818: { type: 1, pos: RfLib.ModUtil.vec3(-90.56008, 125.11326, -155.3074), patrolTarget: true, maxCount: 2 }, 1819: { type: 1, pos: RfLib.ModUtil.vec3(-99.8111, 125.11326, -155.3074), maxCount: 2 }, 1820: { type: 1, pos: RfLib.ModUtil.vec3(-111.0378, 125.11326, -153.0904), maxCount: 1 }, 1821: { type: 1, pos: RfLib.ModUtil.vec3(-121.8991, 125.11326, -130.6455), patrolTarget: true, maxCount: 1 }, 1822: { type: 1, pos: RfLib.ModUtil.vec3(-121.8991, 125.11326, -117.9477), maxCount: 2 }, 1826: { type: 2, pos: RfLib.ModUtil.vec3(-128.4172, 125.11326, -111.6034), patrolTarget: true, maxCount: 2 }, 1827: { type: 2, pos: RfLib.ModUtil.vec3(-123.4189, 125.11326, -91.13579), maxCount: 2 }, 1828: { type: 2, pos: RfLib.ModUtil.vec3(-123.4189, 125.11326, -81.5157), maxCount: 2 }, 1829: { type: 2, pos: RfLib.ModUtil.vec3(-103.0619, 125.11326, -42.3216), patrolTarget: true, maxCount: 1 }, 1830: { type: 2, pos: RfLib.ModUtil.vec3(-82.51349, 125.11326, -44.8114), patrolTarget: true, maxCount: 1 }, 1831: { type: 2, pos: RfLib.ModUtil.vec3(-47.2271, 125.11326, -100.85425), patrolTarget: true, maxCount: 2 }, 1832: { type: 2, pos: RfLib.ModUtil.vec3(-52.2, 125.11326, -35.5918), patrolTarget: true, maxCount: 2 }, 1833: { type: 2, pos: RfLib.ModUtil.vec3(-48.6828, 125.11326, -160.2308), patrolTarget: true, maxCount: 2 }, 1834: { type: 2, pos: RfLib.ModUtil.vec3(-100.9451, 125.11326, -177.6371), patrolTarget: true, maxCount: 1 }, 1836: { type: 3, pos: RfLib.ModUtil.vec3(-102.6266, 125.11326, -150.4238), maxCount: 1 }, 1837: { type: 3, pos: RfLib.ModUtil.vec3(-118.9095, 125.11326, -144.5996), maxCount: 1 }, 1838: { type: 3, pos: RfLib.ModUtil.vec3(-112.6315, 125.11326, -140.8362), maxCount: 1 }, 1839: { type: 3, pos: RfLib.ModUtil.vec3(-112.3536, 125.1718084, -114.5862), maxCount: 2 }, 1840: { type: 3, pos: RfLib.ModUtil.vec3(-101.7635, 125.1718084, -117.3702), maxCount: 1 }, 1841: { type: 3, pos: RfLib.ModUtil.vec3(-102.4981, 130.42541, -117.9558), patrolTarget: true, maxCount: 2 }, 1842: { type: 3, pos: RfLib.ModUtil.vec3(-115.3344, 130.28567, -149.437), patrolTarget: true, maxCount: 2 }, 1843: { type: 3, pos: RfLib.ModUtil.vec3(-81.38572, 125.1642858, -147.9918), maxCount: 2 }, 1844: { type: 3, pos: RfLib.ModUtil.vec3(-67.8284, 125.1642858, -74.9319), patrolTarget: true, maxCount: 2 }, 1845: { type: 3, pos: RfLib.ModUtil.vec3(-98.3385, 125.1431906, -60.7029), patrolTarget: true, maxCount: 2 }, 1846: { type: 4, pos: RfLib.ModUtil.vec3(-86.80429, 130.17893, -64.8283), patrolTarget: true, maxCount: 2 }, 1847: { type: 4, pos: RfLib.ModUtil.vec3(-75.72658, 130.17893, -64.8283), maxCount: 1 }, 1848: { type: 4, pos: RfLib.ModUtil.vec3(-93.70391, 130.17893, -78.0799), patrolTarget: true, maxCount: 1 }, 1849: { type: 4, pos: RfLib.ModUtil.vec3(-86.093633, 130.17893, -87.07223), patrolTarget: true, maxCount: 1 }, 1850: { type: 3, pos: RfLib.ModUtil.vec3(-101.0289, 130.17893, -87.07223), maxCount: 2 }, 1851: { type: 4, pos: RfLib.ModUtil.vec3(-99.186, 135.6718, -84.7485), maxCount: 2 }, 1852: { type: 4, pos: RfLib.ModUtil.vec3(-69.4119, 135.2748, -75.977), maxCount: 2 }, 1853: { type: 4, pos: RfLib.ModUtil.vec3(-73.7917, 135.2748, -84.0968), maxCount: 2 }, 1854: { type: 4, pos: RfLib.ModUtil.vec3(-114.9512, 135.2748, -113.7053), maxCount: 1 }, 1855: { type: 4, pos: RfLib.ModUtil.vec3(-115.4026, 135.2748, -133.609), patrolTarget: true, maxCount: 2 }, 1856: { type: 4, pos: RfLib.ModUtil.vec3(-71.8677, 135.2748, -137.8758), patrolTarget: true, maxCount: 2 }, 1857: { type: 4, pos: RfLib.ModUtil.vec3(-72.2645, 135.2748, -142.9326), maxCount: 2 }, 1858: { type: 4, pos: RfLib.ModUtil.vec3(-129.1263, 133.876, -113.0094), patrolTarget: true, maxCount: 2 }, 1859: { type: 4, pos: RfLib.ModUtil.vec3(-126.1499, 133.876, -134.5437), maxCount: 1 }, 1860: { type: 4, pos: RfLib.ModUtil.vec3(-126.1499, 133.876, -175.2779), maxCount: 1 } }, vehicleSpawners: { 1861: { pos: RfLib.ModUtil.vec3(-84.15722, 127.06705, -120.145) }, 1862: { pos: RfLib.ModUtil.vec3(-104.4271, 127.06705, -97.72778) }, 1863: { pos: RfLib.ModUtil.vec3(-66.7816, 127.06705, -103.73665) }, 1864: { pos: RfLib.ModUtil.vec3(-74.1126, 127.06705, -113.5361) }, 1865: { pos: RfLib.ModUtil.vec3(-94.82246, 127.06705, -157.1337) } }, vehiclePaths: {} } }

  /**
  * Spawners for reinforcements
  * These are generated from spatial maps with util/generateReinforcementInfo.js
  */
  const ReinforcementSpawners: ReinforcementSpawner = { infantrySpawners: { 121: { pos: RfLib.ModUtil.vec3(-814.138, 138.66, 6.51652) }, 122: { pos: RfLib.ModUtil.vec3(-24.3515, 117.256, 438.323) }, 123: { pos: RfLib.ModUtil.vec3(667.846, 121.421, -5.81362) } }, vehicleSpawners: { 131: { pos: RfLib.ModUtil.vec3(-813.049, 140.16, -1.1916) }, 132: { pos: RfLib.ModUtil.vec3(-12.7943, 117.362, 433.301) }, 133: { pos: RfLib.ModUtil.vec3(667.076, 122.587, -0.48308) } } }

  /**
   * Possible types of objectives.
   * New values must be added to ObjectiveTypes and ObjectiveTypeSettings, and should be added to strings.json with prefix "objective."
   */
  export type ObjectiveType = "conquer" | "conquerHold" | "hack" | "captureVehicle";

  /**
   * List of all objective types
   */
  export const ObjectiveTypes: ObjectiveType[] = ["conquer", "conquerHold", "hack", "captureVehicle"];

  /**
   * Settings per objective type
   */
  export interface ObjectiveTypeSetting {
    enabled: boolean
    timesUsed: number
    maxUsed: number

    /** From 0.0 to 1.0 */
    weight: number
  }

  /**
   * Settings for Objective Types, used when generating objectives
   */
  export const ObjectiveTypeSettings: { [key in ObjectiveType]: ObjectiveTypeSetting } = {
    "conquer": {
      enabled: true,
      timesUsed: 0,
      weight: 1.0,
      maxUsed: -1
    },
    "conquerHold": {
      enabled: true,
      timesUsed: 0,
      weight: 1.0,
      maxUsed: 1
    },
    "hack": {
      enabled: false,
      timesUsed: 0,
      weight: 1.0,
      maxUsed: -1
    },
    "captureVehicle": {
      enabled: false,
      timesUsed: 0,
      weight: 1.0,
      maxUsed: -1
    }
  }

  var currentNameIndex = 0;

  export namespace MissionObjectives {

    /**
     * A objective generated for a mission
     */
    export abstract class MissionObjective {
      protected configuration: ObjectiveConfiguration;
      private cleared = false;

      protected nameIndex = 0;

      /** Identical to objId of AreaTrigger for this objective */
      protected key: number;

      protected site: ObjectiveSite;
      protected worldIcon: mod.WorldIcon;
      protected infantryPatrolTargets: mod.Vector[];
      protected vehiclePatrols: mod.Vector[][];

      protected playersInArea: mod.Player[];

      protected enemies: AI.Enemy.SoldierBase[];

      constructor(key: number, nameIndex: number, site: ObjectiveSite, configuration: ObjectiveConfiguration) {
        this.key = key;
        this.site = site;
        this.configuration = configuration;
        this.infantryPatrolTargets = RfLib.ObjectUtil.filterValues<InfantrySpawner>(this.site.infantrySpawners, (config) => config.patrolTarget === true).map(e => e.pos);
        this.vehiclePatrols = Object.values(this.site.vehiclePaths).map(e => e.points);
        this.playersInArea = [];
        this.enemies = [];
        this.nameIndex = nameIndex;

        this.worldIcon = this.createIcon();
        this.setIconName();
      }

      /**
       * Key of this objective which is identical to the ObjId of it's AreaTrigger
       */
      getKey() {
        return this.key;
      }

      getEnemyIds() {
        return this.enemies.map(e => e.getId());
      }

      isCleared() {
        return this.cleared;
      }

      getPos() {
        return this.site.pos;
      }

      getSpawnerType(id: number): AISpawnerType | undefined {
        return id in this.site.infantrySpawners ? this.site.infantrySpawners[id].type : undefined;
      }

      protected getNameMessage() {
        return "rflib." + RfLib.Util.Alphabet[this.nameIndex];
      }

      private createIcon(): mod.WorldIcon {
        let worldIcon = mod.SpawnObject(mod.RuntimeSpawn_Common.WorldIcon, this.site.pos, RfLib.ModUtil.vec3(0, 0, 0));
        mod.SetWorldIconColor(worldIcon, RfLib.ModUtil.vec3(1, 0, 0));
        mod.SetWorldIconImage(worldIcon, mod.WorldIconImages.Cross);
        mod.EnableWorldIconImage(worldIcon, true);
        mod.SetWorldIconOwner(worldIcon, mod.GetTeam(1));
        mod.EnableWorldIconText(worldIcon, true);
        return worldIcon;
      }

      abstract setIconName(): void;

      /**
       * Returns a value >= 0, which is equal to the spawner id for this vehicle, if the given vehicle (based on it's position) was spawned for this objective.
       * If no spawner was found, returns -1
       * Due to the matching of positions, this only makes sense right after a vehicle was spawned.
       */
      vehicleSpawnedForThisObjective(vehicle: mod.Vehicle): number {
        let pos = mod.GetVehicleState(vehicle, mod.VehicleStateVector.VehiclePosition);
        let key = Number(RfLib.ObjectUtil.matchingKey<GenericSpawner>(this.site.vehicleSpawners, (e) => mod.DistanceBetween(e.pos, pos) <= 20));
        return key;
      }

      /**
       * Called when a player enters the AreaTrigger for this objective.
       * Should not be overriden, override functions like onAreaEnter instead.
       */
      playerAreaTriggerEnter(player: mod.Player) {
        this.onAreaEnter(player);

        if (this.playersInArea.length == 0) {
          this.onAreaEnterFirstTime(player);
        }

        this.playersInArea.push(player);

        if (this.playersInArea.length == mod.CountOf(mod.AllPlayers())) {
          this.onAreaEnterLastPlayer(player);
        }
      }

      /**
       * Called when a player exits the AreaTrigger for this objective.
       * Should not be overriden, override functions like onAreaExit instead.
       */
      playerAreaTriggerExit(player: mod.Player) {
        this.onAreaExit(player);

        this.playersInArea.splice(this.playersInArea.findIndex(e => mod.Equals(e, player)), 1);

        if (this.playersInArea.length == 0) {
          this.onAreaExitLastPlayers(player);
        }
      }

      /**
       * Called when an enemy dies.
       * Should not be overriden, override functions like onEnemyKilled instead.
       */
      enemyDied(enemy: mod.Player) {
        let enemyId = mod.GetObjId(enemy);
        let diedSoldier = this.enemies.splice(this.enemies.findIndex(e => e.getId() === enemyId), 1);

        if (diedSoldier.length > 0) {
          this.onEnemyKilled(diedSoldier[0]);

          if (this.enemies.length == 0) {
            this.onLastEnemyKilled(diedSoldier[0]);
          }
        } else {
          RfLib.Log.log("enemyDied()", "Error, player with id \# died, but was not found in objective enemies", enemyId);
        }
      }

      applyClassWeightModifiers(classWeights: { [key in RfLib.ModUtil.SoldierClass]: number }) {
        return {
          [RfLib.ModUtil.SoldierClass.Assault]: classWeights[RfLib.ModUtil.SoldierClass.Assault] * this.configuration.enemyParameters.weightModifiers.antiInfantry,
          [RfLib.ModUtil.SoldierClass.Engineer]: classWeights[RfLib.ModUtil.SoldierClass.Engineer] * (this.configuration.enemyParameters.weightModifiers.engineer.antiTank + this.configuration.enemyParameters.weightModifiers.engineer.antiAir),
          [RfLib.ModUtil.SoldierClass.Recon]: classWeights[RfLib.ModUtil.SoldierClass.Recon] * this.configuration.enemyParameters.weightModifiers.antiInfantry,
          [RfLib.ModUtil.SoldierClass.Support]: classWeights[RfLib.ModUtil.SoldierClass.Support] * this.configuration.enemyParameters.weightModifiers.antiInfantry
        };
      }

      registerSoldier(soldier: AI.Enemy.SoldierBase) {
        this.enemies.push(soldier);
      }

      protected async spawnPopulatingInfantry(maxAmount: number = 99, soldierClass?: mod.SoldierClass): Promise<number> {
        let randomSpawner = RfLib.Util.randomArrayEntry(Object.keys(this.site.infantrySpawners));
        let spawnInfo = this.site.infantrySpawners[Number(randomSpawner)];
        if (randomSpawner) {
          let spawnCount = RfLib.NumberUtil.randomInt(1, (Math.min(spawnInfo.maxCount || 1, maxAmount)));

          // Prepare weights for class selection
          let classWeights = soldierClass == null ? this.applyClassWeightModifiers(Objectives.SpawnTypeConfiguration[spawnInfo.type].classWeights) : null;

          if (classWeights) RfLib.Log.log(Debug.Log.PopulationGeneration, "Class selection weights for spawner with type \#: \#", AISpawnerType[spawnInfo.type], Object.keys(classWeights).map(e => RfLib.ModUtil.SoldierClass[Number(e)] + ": " + classWeights[Number(e) as RfLib.ModUtil.SoldierClass]));

          let classList = [];
          for (let i = 0; i < spawnCount; i++) {
            if (soldierClass == null) {
              let soldierclass = Number(RfLib.Util.selectWeighted(classWeights!)); // Classweights is populated if soldierclass is null
              classList.push(soldierclass);
              soldierClass = RfLib.ModUtil.resolveSoldierClass(soldierclass)
            }

            mod.SpawnAIFromAISpawner(mod.GetSpawner(Number(randomSpawner)), soldierClass, mod.GetTeam(2));
          }
          RfLib.Log.log(Debug.Log.PopulationGeneration, "Spawned \# infantry from spawner \#; Classes: \#", spawnCount, randomSpawner, soldierClass == null ? classList.map(e => RfLib.ModUtil.SoldierClass[e]) : "[as passed]");
          return Promise.resolve(spawnCount);
        }
        RfLib.Log.log("spawnInfantry()", "Unable to spawn, no spawner selected");
        return Promise.reject(100);
      }

      protected async spawnPopulatingVehicles(count: number, vehicles: mod.VehicleList[]) {
        let i = 0;
        while (i < Math.max(count, 0)) {
          let randomSpawner = RfLib.Util.randomArrayEntry(Object.keys(this.site.vehicleSpawners));
          let spawnerInfo = this.site.vehicleSpawners[Number(randomSpawner)];

          let vehicle = RfLib.Util.randomArrayEntry(vehicles);
          if (vehicle == null) {
            RfLib.Log.log("setupObjective()", "Unable to spawn vehicle, no valid vehicle found in list");
            break;
          }
          await Mission.vehicleSpawner.spawnVehicle(Number(randomSpawner), spawnerInfo.pos, vehicle, undefined, true);
          await mod.Wait(0.1);
          i++;
        }
      }

      public setupEnemy(enemy: AI.Enemy.SoldierBase) {
        this.registerSoldier(enemy);

        let enemyType = enemy.getType();
        switch (enemyType) {
          case AI.Enemy.Type.POPULATION:
            this.setupPopulatedEnemy(enemy);
            break;
          case AI.Enemy.Type.REINFORCMENT:
            this.setupReinforcementEnemy(enemy);
            break;
          default:
            enemyType satisfies never;
        }
      }

      protected setupPopulatedEnemy(enemy: AI.Enemy.SoldierBase) {
        RfLib.Log.log(Debug.Log.PopulationGeneration, "Running population setup for enemy \#", enemy.getId());

        let spawnerType = enemy.getSpawnerType();
        if (spawnerType == null) {
          RfLib.Log.log("setupEnemy()", "Enemy \# does not have spawnerType set", enemy.getId());
          return;
        }

        // Determine task
        let task: AI.Enemy.Task = {
          type: AI.Enemy.TaskType.DEFEND,
          position: enemy.getPosition()
        } as AI.Enemy.TaskDefend;

        // Determine if patrolling
        if (this.infantryPatrolTargets.length > 0) {
          let patrolRoll = RfLib.NumberUtil.randomInt(0, 100);
          if (patrolRoll <= SpawnTypeConfiguration[spawnerType].patrolChance) {
            task = {
              type: AI.Enemy.TaskType.PATROL,
              points: RfLib.Util.randomArrayEntries(this.infantryPatrolTargets, RfLib.NumberUtil.randomInt(2, 8), false),
              currentPoint: 0
            } as AI.Enemy.TaskPatrol
          }
        }

        // Determine aggro

        // Patrolling increases high aggro chance
        let weights = RfLib.Util.applyWeightModifiersAdd(SpawnTypeConfiguration[spawnerType].aggroWeights, {
          [AI.Enemy.Aggressivity.NEUTRAL]: 0.2,
          [AI.Enemy.Aggressivity.OFFENSIVE]: 0.5,
          [AI.Enemy.Aggressivity.RUSHER]: 0.3,
        });

        // Crew has higher aggro chance
        if (enemy.getIsCrew()) {
          RfLib.Util.applyWeightModifiersAdd(SpawnTypeConfiguration[spawnerType].aggroWeights, {
            [AI.Enemy.Aggressivity.NEUTRAL]: 0.1,
            [AI.Enemy.Aggressivity.OFFENSIVE]: 0.2,
            [AI.Enemy.Aggressivity.RUSHER]: 0.2,
          });
        }
        enemy.setAggressivity(Number(RfLib.Util.selectWeighted(weights)));

        enemy.assignConfiguration("default");
        enemy.setBaseTask(task);
      }

      protected setupReinforcementEnemy(enemy: AI.Enemy.SoldierBase) {
        RfLib.Log.log(Debug.Log.PopulationGeneration, "Running reinforcement setup for enemy \#", enemy.getId());

        let task: AI.Enemy.TaskTravel = {
          type: AI.Enemy.TaskType.TRAVEL,
          position: this.site.pos
        }

        enemy.setAggressivity(RfLib.NumberUtil.randomInt(AI.Enemy.Aggressivity.OFFENSIVE, AI.Enemy.Aggressivity.RUSHER));
        enemy.assignConfiguration("default");
        enemy.setBaseTask(task);
      }

      public setupVehicle(vehicle: mod.Vehicle, spawnerId?: number) {
        if (spawnerId) { // Spawner from within objective
          this.setupPopulatedVehicle(vehicle, spawnerId);
        } else {
          this.setupReinforcementVehicle(vehicle);
        }
      }

      protected setupPopulatedVehicle(vehicle: mod.Vehicle, spawnerId: number) {
        RfLib.Log.log(Debug.Log.PopulationGeneration, "Running population vehicle setup for vehicle \#", mod.GetObjId(vehicle));

        if (Object.keys(this.site.vehiclePaths).length > 0) {
          let patrolRoll = RfLib.NumberUtil.randomInt(0, 100);
          /*let spawnerType = this.site.vehicleSpawners[spawnerId]?.type;
          if (spawnerType == null) {
            console.log("Cannot determine spawner type for spawner id " + spawnerId + " because it was not found in objective");
          }*/
          if (patrolRoll <= 75) {
            let posList = RfLib.Util.randomArrayEntry(this.vehiclePatrols);
            if (posList) {
              Mission.vehicleSpawner.scheduleVehicleTask({
                vehicle: vehicle,
                task: {
                  type: AI.Enemy.TaskType.PATROL,
                  points: posList
                } as AI.Enemy.TaskPatrol
              });
            }
          }
        }
      }

      protected setupReinforcementVehicle(vehicle: mod.Vehicle) {
        RfLib.Log.log(Debug.Log.PopulationGeneration, "Running reinforcement vehicle setup for vehicle \#", mod.GetObjId(vehicle));

        Mission.vehicleSpawner.scheduleVehicleTask({
          vehicle: vehicle,
          task: {
            type: AI.Enemy.TaskType.TRAVEL,
            position: this.site.pos
          } as AI.Enemy.TaskTravel
        });
      }

      protected abstract updateObjectiveText(): void;

      /**
       * Any work to be done when the mission is started
       */
      abstract setupObjective(): void;

      /**
       * Should be called by subclasses when the objective is fulfilled
       */
      protected objectiveCleared() {
        this.cleared = true;
        Mission.onObjectiveCleared();
      }

      protected onAreaEnter(player: mod.Player): void { };
      protected onAreaEnterFirstTime(player: mod.Player): void { };
      protected onAreaEnterLastPlayer(player: mod.Player): void { };
      protected onAreaExit(player: mod.Player): void { };
      protected onAreaExitLastPlayers(player: mod.Player): void { };
      protected onEnemyKilled(enemy: AI.Enemy.SoldierBase): void { };
      protected onLastEnemyKilled(enemy: AI.Enemy.SoldierBase): void { };

      protected async createReinforcements(config: ReinforcementConfiguration) {
        let possibleInfantrySpawners = Object.keys(ReinforcementSpawners.infantrySpawners).filter(e => this.site.preventReinforcementSpawners == null || this.site.preventReinforcementSpawners.includes(Number(e) - 120));
        let possibleVehicleSpawners = Object.keys(ReinforcementSpawners.vehicleSpawners).filter(e => this.site.preventReinforcementSpawners == null || this.site.preventReinforcementSpawners.includes(Number(e) - 130));

        if (possibleInfantrySpawners.length == 0) {
          RfLib.Log.log("createReinforcements()", "No spawners available. Blocked spawners: \#", this.site.preventReinforcementSpawners);
          return;
        }

        let spawner = RfLib.Util.randomArrayEntries(possibleInfantrySpawners, Math.max(1, config.maxDirections), true);

        if (config.classWeights == null) {
          config.classWeights = {
            [RfLib.ModUtil.SoldierClass.Assault]: 0.9,
            [RfLib.ModUtil.SoldierClass.Engineer]: 0.8,
            [RfLib.ModUtil.SoldierClass.Recon]: 0.05,
            [RfLib.ModUtil.SoldierClass.Support]: 1.0
          }
        }
        let classWeights = this.applyClassWeightModifiers(config.classWeights);

        if (config.infantryCount != null) {
          for (let i = 0; i < config.infantryCount; i++) {
            let selectedSpawner = Number(RfLib.Util.randomArrayEntry(spawner));
            Mission.ObjectiveRequiringReinforcements.push({
              objectiveId: this.key,
              spawner: selectedSpawner
            });
            mod.SpawnAIFromAISpawner(mod.GetSpawner(selectedSpawner), RfLib.ModUtil.resolveSoldierClass(Number(RfLib.Util.selectWeighted(classWeights))), mod.GetTeam(2));
            await mod.Wait(0.1);
          }
        }

        if (config.vehicles.lightCount != null && config.vehicles.allowedLight != null) {
          for (let i = 0; i < config.vehicles.lightCount; i++) {
            let spawner = Number(RfLib.Util.randomArrayEntry(possibleVehicleSpawners));
            await Mission.vehicleSpawner.spawnVehicle(spawner, ReinforcementSpawners.vehicleSpawners[spawner].pos, RfLib.Util.randomArrayEntry(config.vehicles.allowedLight)!, this.getKey(), true);
            await mod.Wait(0.1);
          }
        }

        if (config.vehicles.heavyCount != null) {
          for (let i = 0; i < config.vehicles.heavyCount; i++) {
            let spawner = Number(RfLib.Util.randomArrayEntry(possibleVehicleSpawners));
            await Mission.vehicleSpawner.spawnVehicle(spawner, ReinforcementSpawners.vehicleSpawners[spawner].pos, RfLib.Util.randomArrayEntry(Mission.EnemyHeavyVehicles)!, this.getKey(), true);
            await mod.Wait(0.1);
          }
        }

        // ToDo air vehicles
      }
    }
    interface ObjectiveConfiguration {
      enemyParameters: Mission.EnemyParametersForObjective
    }

    export abstract class PopulatedObjective extends MissionObjective {
      protected declare configuration: PopulatedObjectiveConfiguration;

      constructor(key: number, nameIndex: number, site: ObjectiveSite, config: PopulatedObjectiveConfiguration) {
        super(key, nameIndex, site, config);
        this.configuration = config;
      }

      async setupObjective() {
        RfLib.Log.log(Debug.Log.PopulationGeneration, "Setup Objective for \#", this.key);

        // Prepare variables
        let baseInfantryMin = 4 + ((this.site.size + 1) ** 2) + (Mission.parameters.playerCount * 2), baseInfantryMax = baseInfantryMin + ((this.site.size + 2) ** 2) + Math.min(Mission.parameters.playerCount, 6) ** 2;
        let infantryCount = RfLib.NumberUtil.randomInt(baseInfantryMin, baseInfantryMax);

        RfLib.Log.log(Debug.Log.PopulationGeneration, "\#", { baseInfantryMin: baseInfantryMin, baseInfantryMax: baseInfantryMax, infantryCount: infantryCount });

        if (this.configuration.enemyParameters.vehicles.allowLight >= Mission.SettingVehiclesWithTransport.TRANSPORT) {
          let transportOnly = this.configuration.enemyParameters.vehicles.allowLight == Mission.SettingVehiclesWithTransport.TRANSPORT;

          this.configuration.runtime.vehicles.lightCount = RfLib.NumberUtil.randomInt(0, Math.min(Mission.parameters.playerCount, 6));
          if (Debug.ForceSpawnEnemyVehicles) this.configuration.runtime.vehicles.lightCount = Math.max(this.configuration.runtime.vehicles.lightCount, 2);

          this.configuration.runtime.vehicles.allowedLight = transportOnly ? Mission.EnemyTransport : [...Mission.EnemyTransport, ...Mission.EnemyLightVehicles];

          if (!transportOnly) {
            if (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY) {
              this.configuration.runtime.vehicles.allowedLight.push(...Mission.EnemyTransport); // Transports are more likely
            }
            if (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.HARD) {
              this.configuration.runtime.vehicles.allowedLight.push(...Mission.EnemyLightVehicles); // Light vehicles are more likely
            }
          }

          infantryCount -= RfLib.NumberUtil.randomInt(this.configuration.runtime.vehicles.lightCount * 2, this.configuration.runtime.vehicles.lightCount * 4);
          RfLib.Log.log(Debug.Log.PopulationGeneration, "\#", { lightCount: this.configuration.runtime.vehicles.lightCount, infantryCount: infantryCount });
        }
        if (this.configuration.enemyParameters.vehicles.allowHeavy) {
          this.configuration.runtime.vehicles.heavyCount = RfLib.NumberUtil.randomInt(0, Math.max(1, Math.round(Mission.parameters.playerCount / (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY ? 4 : Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.MEDIUM ? 3 : 2))));
          if (Debug.ForceSpawnEnemyVehicles) this.configuration.runtime.vehicles.heavyCount = Math.max(this.configuration.runtime.vehicles.heavyCount, 1);

          infantryCount -= RfLib.NumberUtil.randomInt(this.configuration.runtime.vehicles.heavyCount * 4, this.configuration.runtime.vehicles.heavyCount * 8);
          RfLib.Log.log(Debug.Log.PopulationGeneration, "\#", { heavyCount: this.configuration.runtime.vehicles.heavyCount, infantryCount: infantryCount });
        }
        if (this.configuration.enemyParameters.vehicles.allowAir >= Mission.SettingVehiclesWithTransport.TRANSPORT) {
          let transportOnly = this.configuration.enemyParameters.vehicles.allowAir == Mission.SettingVehiclesWithTransport.TRANSPORT;

          this.configuration.runtime.vehicles.heliCount = RfLib.NumberUtil.randomInt(0, Math.max(1, Math.round(Mission.parameters.playerCount / (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY ? 5 : Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.MEDIUM ? 4.5 : 4))));
          if (Debug.ForceSpawnEnemyVehicles) this.configuration.runtime.vehicles.heliCount = Math.max(this.configuration.runtime.vehicles.heliCount, 1);

          this.configuration.runtime.vehicles.allowedHelis = transportOnly ? Mission.EnemyTransportHelis : [...Mission.EnemyTransportHelis, ...Mission.EnemyAttackHelis];

          if (!transportOnly) {
            if (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY) {
              this.configuration.runtime.vehicles.allowedHelis.push(...Mission.EnemyTransportHelis); // Transport helis are more likely
            }
            if (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.HARD) {
              this.configuration.runtime.vehicles.allowedHelis.push(...Mission.EnemyAttackHelis); // Attack helis are more likely
            }
          }

          infantryCount -= RfLib.NumberUtil.randomInt(this.configuration.runtime.vehicles.heliCount * 3, this.configuration.runtime.vehicles.heliCount * 6);
          RfLib.Log.log(Debug.Log.PopulationGeneration, "\#", { heliCount: this.configuration.runtime.vehicles.heliCount, infantryCount: infantryCount });

          let basePlaneMax = Math.max(0, Math.round(Mission.parameters.playerCount / (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY ? 8 : Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.MEDIUM ? 6 : 4)));
          this.configuration.runtime.vehicles.planeCount = RfLib.NumberUtil.randomInt(0, RfLib.NumberUtil.clampNumber(basePlaneMax, 0, Math.max(0, (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.HARD ? 3 : 2) - this.configuration.runtime.vehicles.heliCount)));
          if (Debug.ForceSpawnEnemyVehicles) this.configuration.runtime.vehicles.planeCount = Math.max(this.configuration.runtime.vehicles.planeCount, 1);

          RfLib.Log.log(Debug.Log.PopulationGeneration, "\#", { planeCount: this.configuration.runtime.vehicles.planeCount, infantryCount: infantryCount });
        }

        this.configuration.runtime.infantryCount = RfLib.NumberUtil.clampNumber(infantryCount, baseInfantryMin, baseInfantryMax);
        RfLib.Log.log(Debug.Log.PopulationGeneration, "\#", { [infantryCount + "_final"]: this.configuration.runtime.infantryCount });

        // Spawn infantry
        let i = 0;
        while (i < this.configuration.runtime.infantryCount) {
          i += await this.spawnPopulatingInfantry(Math.min(6, this.configuration.runtime.infantryCount - i));
          await mod.Wait(0.1);
        }

        // Spawn Light vehicles
        if (this.configuration.runtime.vehicles.allowedLight != null) await this.spawnPopulatingVehicles(this.configuration.runtime.vehicles.lightCount || 0, this.configuration.runtime.vehicles.allowedLight);

        // Spawn Heavy vehicles
        await this.spawnPopulatingVehicles(this.configuration.runtime.vehicles.heavyCount || 0, (Mission.EnemyHeavyVehicles));

        // ToDo air vehicles
      }
    }
    interface PopulatedObjectiveConfiguration extends ObjectiveConfiguration {
      runtime: {
        infantryCount?: number
        vehicles: {
          lightCount?: number
          allowedLight?: mod.VehicleList[]
          heavyCount?: number
          heliCount?: number
          planeCount?: number
          allowedHelis?: mod.VehicleList[]
        }
      }
    }

    export class Conquer extends PopulatedObjective {
      override setIconName(): void {
        mod.SetWorldIconText(this.worldIcon, mod.Message("objective.conquer.icon", this.getNameMessage()));
      }

      protected override updateObjectiveText() {
        Mission.updateInfoTextForObjective(this, mod.Message("objective.conquer.instruction", this.getNameMessage()), mod.Message("ui.objectiveInfo.enemiesLeft", this.enemies.length));
      }

      override onLastEnemyKilled() {
        this.objectiveCleared();
      }

      override registerSoldier(soldier: AI.Enemy.SoldierBase): void {
        super.registerSoldier(soldier);
        this.updateObjectiveText();
      }

      override onEnemyKilled() {
        this.updateObjectiveText();

        if (this.enemies.length <= 5) {
          for (let enemy of this.enemies) {
            mod.SpotTarget(enemy.getPlayer(), mod.SpotStatus.SpotInBoth);
          }
        }
      }
    }

    export enum ConquerAndHoldPhase {
      CONQUER,
      PREPARE_HOLD,
      HOLD
    }
    export class ConquerAndHold extends PopulatedObjective {
      private phase: ConquerAndHoldPhase = ConquerAndHoldPhase.CONQUER;
      private enemiesArrivingIn: number;

      constructor(key: number, nameIndex: number, site: ObjectiveSite, config: PopulatedObjectiveConfiguration) {
        super(key, nameIndex, site, config);
        this.phase = ConquerAndHoldPhase.CONQUER;
        this.enemiesArrivingIn = 10;
      }

      override setIconName(): void {
        this.phase == null || this.phase == ConquerAndHoldPhase.CONQUER ? mod.SetWorldIconText(this.worldIcon, mod.Message("objective.conquer.icon", this.getNameMessage())) : mod.SetWorldIconText(this.worldIcon, mod.Message("objective.hold.icon", this.getNameMessage()));
      }

      protected override updateObjectiveText() {
        if (this.phase == ConquerAndHoldPhase.CONQUER) {
          Mission.updateInfoTextForObjective(this, mod.Message("objective.conquer.instruction", this.getNameMessage()), mod.Message("ui.objectiveInfo.enemiesLeft", this.enemies.length));
        } else if (this.phase == ConquerAndHoldPhase.PREPARE_HOLD) {
          Mission.updateInfoTextForObjective(this, mod.Message("objective.hold.instruction", this.getNameMessage()), mod.Message("ui.objectiveInfo.reinforcementsSpawnIn", this.enemiesArrivingIn));
        } else {
          Mission.updateInfoTextForObjective(this, mod.Message("objective.hold.instruction", this.getNameMessage()), mod.Message("ui.objectiveInfo.enemiesLeft", this.enemies.length));
        }
      }

      override async setupObjective(): Promise<void> {
        if (Debug.Objectives.skipConquerHoldConquer === true) {
          this.increasePhase();
        } else {
          super.setupObjective();
        }
      }

      private increasePhase() {
        this.phase++;
        if (this.phase === ConquerAndHoldPhase.PREPARE_HOLD) {
          this.updateObjectiveText();
          this.setIconName();
          this.countdown();
        } else if (this.phase === ConquerAndHoldPhase.HOLD) {
          this.setIconName();

          let config: ReinforcementConfiguration = {
            maxDirections: this.site.size + 1,
            vehicles: {}
          }
          let infantryCount = RfLib.NumberUtil.randomInt(2 + (Mission.parameters.playerCount * 2), 2 + (Mission.parameters.playerCount * 2) + Math.min(Mission.parameters.playerCount * 2, 6));
          RfLib.Log.log(Debug.Log.ReinforcmentGeneration, "\#", { infantryCount_initial: config.infantryCount });

          if (this.configuration.enemyParameters.vehicles.allowLight >= Mission.SettingVehiclesWithTransport.TRANSPORT) {
            let transportOnly = this.configuration.enemyParameters.vehicles.allowLight == Mission.SettingVehiclesWithTransport.TRANSPORT;

            config.vehicles.lightCount = RfLib.NumberUtil.randomInt(1, Math.min(Math.ceil(Mission.parameters.playerCount / 2), 4));
            infantryCount -= config.vehicles.lightCount * 2;

            config.vehicles.allowedLight = transportOnly ? Mission.EnemyTransport : [...Mission.EnemyTransport, ...Mission.EnemyLightVehicles];

            if (!transportOnly) {
              if (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY) {
                config.vehicles.allowedLight.push(...Mission.EnemyTransport); // Transports are more likely
              }
              if (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.HARD) {
                config.vehicles.allowedLight.push(...Mission.EnemyLightVehicles); // Light vehicles are more likely
              }
            }

            RfLib.Log.log(Debug.Log.ReinforcmentGeneration, "\#", { lightCount: config.vehicles.lightCount, infantryCount: infantryCount });
          }

          if (this.configuration.enemyParameters.vehicles.allowHeavy) {
            config.vehicles.heavyCount = RfLib.NumberUtil.randomInt(0, Math.max(1, Math.round(Mission.parameters.playerCount / (Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.EASY ? 4 : Mission.parameters.objectiveDifficulty === Mission.SettingDifficulty.MEDIUM ? 3 : 2))));
            infantryCount -= config.vehicles.heavyCount * 3;
            RfLib.Log.log(Debug.Log.ReinforcmentGeneration, "\#", { heavyCount: config.vehicles.heavyCount, infantryCount: infantryCount });
          }

          config.infantryCount = RfLib.NumberUtil.clampNumber(infantryCount, 4, 34);

          // ToDo Air vehicles

          RfLib.Log.log(Debug.Log.ReinforcmentGeneration, "\#", { infantryCount_final: config.infantryCount });

          this.createReinforcements(config);
        }
      }

      private async countdown() {
        await mod.Wait(1);
        this.enemiesArrivingIn -= 1;
        this.updateObjectiveText();
        if (this.enemiesArrivingIn > 0) {
          this.countdown();
        } else {
          this.increasePhase();
        }
      }

      override onLastEnemyKilled() {
        if (this.phase === ConquerAndHoldPhase.CONQUER) {
          this.increasePhase();
        }
        if (this.phase === ConquerAndHoldPhase.HOLD) {
          this.objectiveCleared();
        }
      }

      override registerSoldier(soldier: AI.Enemy.SoldierBase): void {
        super.registerSoldier(soldier);
        this.updateObjectiveText();
      }

      override onEnemyKilled() {
        this.updateObjectiveText();

        if (this.enemies.length <= 5) {
          for (let enemy of this.enemies) {
            mod.SpotTarget(enemy.getPlayer(), mod.SpotStatus.SpotInBoth);
          }
        }
      }
    }
  }

  export function generateObjective(): boolean {
    // Get site for this objective
    let siteKey = RfLib.Util.randomArrayEntry(RfLib.ObjectUtil.filterKeys(ObjectiveSites, site => site.used !== true));
    if (siteKey == null) {
      RfLib.Log.log("generateObjective()", "No position found in ObjectivePositions; unable to create objective");
      return false;
    }
    let site = ObjectiveSites[Number(siteKey)];
    site.used = true;

    // Get random objective type
    let objectiveTypeKey = RfLib.Util.randomArrayEntry<ObjectiveType>(RfLib.ObjectUtil.filterKeys<Objectives.ObjectiveTypeSetting>(Objectives.ObjectiveTypeSettings, (val) => val.enabled && (val.maxUsed < 0 || val.timesUsed < val.maxUsed)) as Objectives.ObjectiveType[]); // ToDo use weights
    if (objectiveTypeKey == null) {
      RfLib.Log.log("generateObjective()", "No objective type setting found in ObjectiveTypeSettings; unable to create objective");
      return false;
    }
    let objectiveType = ObjectiveTypeSettings[objectiveTypeKey];
    objectiveType.timesUsed++;

    let objective = null;

    switch (objectiveTypeKey) {
      case "conquer":
        objective = new MissionObjectives.Conquer(Number(siteKey), currentNameIndex, site, {
          enemyParameters: Mission.createEnemyParameters(),
          runtime: {
            vehicles: {}
          }
        });
        break;
      case "conquerHold":
        objective = new MissionObjectives.ConquerAndHold(Number(siteKey), currentNameIndex, site, {
          enemyParameters: Mission.createEnemyParameters(),
          runtime: {
            vehicles: {}
          }
        });
        break;
      case "hack":
        return false;
      case "captureVehicle":
        return false;
      default: objectiveTypeKey satisfies never;
    }

    currentNameIndex++;

    objective!.setupObjective();
    Mission.missionObjectives.push(objective!);
    return true;
  }

}

namespace Mission {

  interface ScheduledVehicleTask {
    vehicle: mod.Vehicle,
    task: AI.Enemy.Task
  }

  /**
   * Handles spawning of vehicles and filling crew into vehicles
   */
  export class VehicleSpawner {

    /** Crew for vehicles that still needs to be spawned */
    private crewNeeded = 0;

    /** Crew currently in process of spawning. This is increased in the spawn loop, and decreased once an AI is spawned and pushed into a vehicle */
    private crewSpawning = 0;

    private vehicleTaskScheduler: ScheduledVehicleTask[] = [];

    constructor() {
      this.crewSpawnLoop();
      this.vehicleTasksLoop();
    }

    /**
     * Spawn loop for crew
     * Spawning AI from one spawner too fast leads to issues, this spawn loop ensures 0.2 seconds between individual spawns.
     * Required crew is added by increasing crewNeeded, which will automtically spawn crew as soon as possible.
     */
    private async crewSpawnLoop() {
      let spawner = mod.GetSpawner(NodeList.NODE_ENEMY_CREW_SPAWNER);
      while (true) {
        if (this.crewNeeded > 0 && this.crewSpawning == 0) {
          mod.SpawnAIFromAISpawner(spawner, mod.SoldierClass.Engineer, mod.GetTeam(2));  // ToDo random classes?  
          this.crewNeeded--;
          this.crewSpawning++;
        }
        await mod.Wait(0.2);
      }
    }

    private async vehicleTasksLoop() {
      while (true) {
        if (this.vehicleTaskScheduler.length > 0) {
          let occupied = mod.IsVehicleOccupied(this.vehicleTaskScheduler[0].vehicle);
          if (occupied) {
            let occupants = mod.GetAllPlayersInVehicle(this.vehicleTaskScheduler[0].vehicle);

            for (let i = 0; i < mod.CountOf(occupants); i++) {
              let id = mod.GetObjId(mod.ValueInArray(occupants, i));
              if (id in Mission.globalEnemyList) {
                Mission.globalEnemyList[id].setTask(this.vehicleTaskScheduler[0].task);
              }
            }
            this.vehicleTaskScheduler.shift();
          }
        }

        await mod.Wait(0.2);
      }
    }

    /**
     * Spawn a vehicle from the given spawner
     * @param spawnerId ID of the VehicleSpawner
     * @param pos Position of the spawner (mod.getObjectPosition() does not work with VehicleSpawners)
     * @param vehicle Vehicle to spawn
     * @param withCrew Automatically spawn and push crew into the vehicle or not
     */
    public async spawnVehicle(spawnerId: number, pos: mod.Vector, vehicle: mod.VehicleList, externalForObjective?: number, withCrew?: boolean) {
      let spawner = mod.GetVehicleSpawner(spawnerId); // ToDo check if found
      mod.SetVehicleSpawnerVehicleType(spawner, vehicle);
      mod.ForceVehicleSpawnerSpawn(spawner);

      if (externalForObjective != null) {
        ObjectivesRequiringVehiclesFromExternal.push({ position: pos, objectiveId: externalForObjective });
      }

      if (withCrew) {
        PositionsRequiringCrewForVehicle.push({ position: pos, spawnerId: spawnerId });
      }
    }

    /**
     * Called when a vehicle has been spawned. Checks if vehicle requires crew and, if so, schedules crew for spawning
     * @param vehicle 
     * @returns 
     */
    public handleVehicleCrewRequirement(vehicle: mod.Vehicle, forObjective: number, isReinforcement: boolean) {
      let pos = mod.GetVehicleState(vehicle, mod.VehicleStateVector.VehiclePosition);

      // Find closest of positions requiring crew spawns
      let closestDistance = null;
      let spawnerRequiringCrewIndex = -1;
      for (let i = 0; i < PositionsRequiringCrewForVehicle.length; i++) {
        let positionNeedingCrew = PositionsRequiringCrewForVehicle[i];
        let distance = mod.DistanceBetween(pos, positionNeedingCrew.position);
        if (distance <= 25 && (closestDistance === null || distance < closestDistance)) {
          closestDistance = distance;
          spawnerRequiringCrewIndex = i;
        }
      }

      // No position close enough -> No crew spawn needed
      if (spawnerRequiringCrewIndex < 0) return;

      // Remove this spawner
      PositionsRequiringCrewForVehicle.splice(spawnerRequiringCrewIndex, 1);

      // For vehicles with > 2 seats (excludes planes, attack choppers, etc.), randomize occupancy
      let seatCount = mod.GetVehicleSeatCount(vehicle);
      if (seatCount > 2) seatCount = RfLib.NumberUtil.randomInt(seatCount - 2, seatCount);

      // Add vehicle to list of vehicles requiring crew
      VehicleRequiringCrew.push({
        vehicle: vehicle,
        amount: seatCount,
        forObjective: forObjective,
        isReinforcement: isReinforcement
      });

      this.crewNeeded += seatCount;
    }

    /**
     * Called when an enemy is spawned from the Crew Spawner. Pushes the enemy into an awaiting vehicle and reduces crewSpawning amount.
     */
    public handleCrewSpawn(player: mod.Player) {
      this.crewSpawning--;

      // Sometimes handleCrewSpawn() is called twice for the same player. Because the the vehicle is already filled in that case, the player is killed.
      // To prevent this from happening players already in vehicles are skipped for now, until I figure out why this happens
      /*if(mod.GetPlayerVehicleSeat(player) > 0){
        RfLib.Log.log("handleCrewSpawn()", "Player \# is being handled but is already in vehicle, skipping", mod.GetObjId(player));
        return;
      }*/

      if (VehicleRequiringCrew.length == 0) {
        RfLib.Log.log("handleCrewSpawn()", "Player \# spawned, but no vehicle is requiring crew at the moment", mod.GetObjId(player));
        //mod.Kill(player);
        return;
      }

      // ToDo assign configuration
      RfLib.Log.log(Debug.Log.EnemySpawning, "Player \# is forced into vehicle \#, which currently has \# seats filled", mod.GetObjId(player), mod.GetObjId(VehicleRequiringCrew[0].vehicle), mod.CountOf(mod.GetAllPlayersInVehicle(VehicleRequiringCrew[0].vehicle)));
      let targetVehicle = VehicleRequiringCrew[0];
      mod.ForcePlayerToSeat(player, targetVehicle.vehicle, -1);
      targetVehicle.amount -= 1;
      if (targetVehicle.amount <= 0) {
        RfLib.Log.log(Debug.Log.EnemySpawning, "Vehicle \# has all seats filled, removing from queue", mod.GetObjId(VehicleRequiringCrew[0].vehicle));
        VehicleRequiringCrew.shift();
      }

      // Register for objective of vehicle
      let objective = Mission.missionObjectives.find(e => e.getKey() === targetVehicle.forObjective);
      if (objective) {
        let soldier = new AI.Enemy.DefaultSoldier(player, targetVehicle.isReinforcement ? AI.Enemy.Type.REINFORCMENT : AI.Enemy.Type.POPULATION, undefined, true);
        soldier.assignConfiguration("default");
        objective.setupEnemy(soldier);
      }
    }

    public scheduleVehicleTask(vehicleTask: ScheduledVehicleTask) {
      this.vehicleTaskScheduler.push(vehicleTask);
    }
  }

  export var missionObjectives: Objectives.MissionObjectives.MissionObjective[] = [];

  export var relevantObjectivePerPlayer: { [key: number]: number } = {};
  export var objectiveInfoTexts: { [key: number]: { first: mod.Message, second: mod.Message | undefined } } = {};

  export const vehicleSpawner: VehicleSpawner = new VehicleSpawner();

  export enum SettingDifficulty {
    EASY, MEDIUM, HARD
  }
  export enum SettingRandomNoYes {
    RANDOM, NO, YES
  }
  export enum SettingVehiclesWithTransport {
    RANDOM, NO, TRANSPORT, ALL
  }

  export interface CrewRequirement {
    vehicle: mod.Vehicle
    amount: number
    forObjective: number
    isReinforcement: boolean
  }

  export var started = false;
  export var parameters: MissionParameters;

  /**
   * Objectives spawn reinforcements from one the reinforcement spawners. To assing the spawned player to the objective, this object keeps track of objectives that have triggered a spawn from specific spawner.
   * When a player is spawned from a reinforcement spawner, this list is checked to see if any objective is awaiting reinforcements from that spawner, in which case the enemy is assigned to the objective.
   */
  export var ObjectiveRequiringReinforcements: { spawner: number, objectiveId: number }[] = [];

  /**
   * Vehicles spawned on a VehicleSpawner of the objective are automatically assigned.
   * Sometimes vehicles are spawned outside of objectives (for example for reinforcments), in which case the spawners' position is matched to the objective id.
   * If a vehicle spawns near the given spawner, it is assigned to the first waiting objective.
   */
  export var ObjectivesRequiringVehiclesFromExternal: { position: mod.Vector, objectiveId: number }[] = [];

  /**
   * Crew is always spawned from a global generic spawner and then teleported into the vehicle.
   * When a vehicle is scheduled for spawning, the spawners location is added to this list. Once a vehicle appears in that location, it and it's crew requirement is added to VehicleRequiringCrew, and the crew spawn scheduled.
   */
  export var PositionsRequiringCrewForVehicle: { position: mod.Vector, spawnerId: number }[] = [];

  /**
   * Crew is always spawned from a global generic spawner and then teleported into the vehicle.
   * A spawned vehicle uses this list to demand crew. Whenever an enemy is spawned from the crew AISpawner, it is pushed into an awaiting vehicle.
   */
  export var VehicleRequiringCrew: CrewRequirement[] = [];

  export var globalEnemyList: { [key: number]: AI.Enemy.SoldierBase } = {};

  export const AllyTransport: mod.VehicleList[] = [mod.VehicleList.Flyer60, mod.VehicleList.Marauder];
  export const AllyLightVehicles: mod.VehicleList[] = [mod.VehicleList.M2Bradley];
  export const AllyHeavyVehicles: mod.VehicleList[] = [mod.VehicleList.Abrams, mod.VehicleList.Gepard];
  export const AllyTransportHelis: mod.VehicleList[] = [mod.VehicleList.UH60];
  export const AllyAttackHelis: mod.VehicleList[] = [mod.VehicleList.AH64];
  export const AllyPlanes: mod.VehicleList[] = [mod.VehicleList.F22, mod.VehicleList.F16];

  export const EnemyTransport: mod.VehicleList[] = [mod.VehicleList.Vector, mod.VehicleList.Marauder_Pax];
  export const EnemyLightVehicles: mod.VehicleList[] = [mod.VehicleList.CV90];
  export const EnemyHeavyVehicles: mod.VehicleList[] = [mod.VehicleList.Leopard, mod.VehicleList.Cheetah];
  export const EnemyTransportHelis: mod.VehicleList[] = [mod.VehicleList.UH60_Pax];
  export const EnemyAttackHelis: mod.VehicleList[] = [mod.VehicleList.Eurocopter];
  export const EnemyPlanes: mod.VehicleList[] = [mod.VehicleList.SU57, mod.VehicleList.JAS39];

  export interface MissionParameters {
    playerCount: number;
    objectiveCountTarget: number;
    enemyDifficulty: SettingDifficulty;
    objectiveDifficulty: SettingDifficulty;
    lightVehiclesAlly: SettingRandomNoYes;
    heavyVehiclesAlly: SettingRandomNoYes;
    airVehiclesAlly: SettingVehiclesWithTransport;
    lightVehiclesEnemy: SettingVehiclesWithTransport;
    heavyVehiclesEnemy: SettingRandomNoYes;
    airVehiclesEnemy: SettingVehiclesWithTransport;
    runtime: {
      allyVehiclesSpawned: {
        total?: number,
        light?: number,
        heavy?: number,
        helis?: number,
        planes?: number,
        airType?: SettingVehiclesWithTransport
      }
    }
  }

  interface EnemyWeights {
    antiInfantry: number
    engineer: {
      antiTank: number
      antiAir: number
    }
  }

  export interface EnemyParametersForObjective {
    vehicles: {
      allowLight: SettingVehiclesWithTransport
      allowHeavy: boolean
      allowAir: SettingVehiclesWithTransport
    }
    weightModifiers: EnemyWeights
  }

  function resolveRandomNoYes(value: SettingRandomNoYes): boolean {
    if (value === SettingRandomNoYes.RANDOM) value = RfLib.NumberUtil.randomInt(SettingRandomNoYes.NO, SettingRandomNoYes.YES);
    return value === SettingRandomNoYes.YES;
  }

  function resolveVehicleWithTransport(value: SettingVehiclesWithTransport): SettingVehiclesWithTransport {
    if (value === SettingVehiclesWithTransport.RANDOM) value = RfLib.NumberUtil.randomInt(SettingVehiclesWithTransport.NO, SettingVehiclesWithTransport.ALL);
    return value;
  }

  export function setupEnemy(player: mod.Player) {
    mod.AIBattlefieldBehavior(player);

    if (Mission.parameters.enemyDifficulty === SettingDifficulty.EASY) {
      mod.SetPlayerMaxHealth(player, 100);
      mod.SetPlayerMovementSpeedMultiplier(player, 0.75);
      mod.AIGadgetSettings(player, true, true, true);
    }
    if (Mission.parameters.enemyDifficulty === SettingDifficulty.MEDIUM) {
      mod.SetPlayerMaxHealth(player, 200);
      mod.AIGadgetSettings(player, true, true, true);
    }
    if (Mission.parameters.enemyDifficulty === SettingDifficulty.HARD) {
      mod.SetPlayerMaxHealth(player, 200);
      mod.AIGadgetSettings(player, true, true, false);
    }

    if (Debug.EnemyBehaviour.preventTargeting) mod.AIEnableTargeting(player, false);
  }

  export function registerSoldier(soldier: AI.Enemy.SoldierBase) {
    globalEnemyList[soldier.getId()] = soldier;
  }

  export function startMission(byPlayer: mod.Player) {
    Mission.started = true;

    // Close all setup screens
    RfLib.UI.closeScreen("setup")

    // Setup parameters
    Mission.parameters = {
      playerCount: RfLib.UI.getComponent<RfLib.UI.Components.NumberInputComponent>("setup_playercount", byPlayer)?.getValue() || 1,
      objectiveCountTarget: RfLib.UI.getComponent<RfLib.UI.Components.NumberInputComponent>("setup_objectivecount", byPlayer)?.getValue() || 1,
      enemyDifficulty: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_enemy_difficulty", byPlayer)?.getValue() || 0,
      objectiveDifficulty: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_objective_difficulty", byPlayer)?.getValue() || 0,
      lightVehiclesAlly: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_lightVehicles", byPlayer)?.getValue() || SettingRandomNoYes.RANDOM,
      heavyVehiclesAlly: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_heavyVehicles", byPlayer)?.getValue() || SettingRandomNoYes.RANDOM,
      airVehiclesAlly: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_airVehicles", byPlayer)?.getValue() || SettingVehiclesWithTransport.RANDOM,
      lightVehiclesEnemy: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_lightVehicles_enemy", byPlayer)?.getValue() || SettingVehiclesWithTransport.RANDOM,
      heavyVehiclesEnemy: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_heavyVehicles_enemy", byPlayer)?.getValue() || SettingRandomNoYes.RANDOM,
      airVehiclesEnemy: RfLib.UI.getComponent<RfLib.UI.Components.EnumInputComponent>("setup_airVehicles_enemy", byPlayer)?.getValue() || SettingVehiclesWithTransport.RANDOM,
      runtime: {
        allyVehiclesSpawned: {}
      }
    }

    // Set difficulty options
    if (parameters.enemyDifficulty === SettingDifficulty.EASY) {
      mod.SetAIToHumanDamageModifier(0.667);
    }
    if (parameters.enemyDifficulty === SettingDifficulty.MEDIUM) {
      mod.SetAIToHumanDamageModifier(1.0);
    }
    if (parameters.enemyDifficulty === SettingDifficulty.HARD) {
      mod.SetAIToHumanDamageModifier(2.0);
    }

    // Spawn ally vehicles
    spawnAllyVehicles();

    RfLib.Log.logDirect("Mission parameters: \#", Mission.parameters);

    // Open objective screen for all players
    // ToDo: Must also open this screen for players joining an ongoing mission
    Util.doForAllHumanPlayers(player => {
      let createdScreen = RfLib.UI.getOrConstructScreen("objectiveInfo", player, () => {
        let screen = new RfLib.UI.Screens.Screen({
          name: "objectiveInfo",
          anchor: mod.UIAnchor.TopLeft,
          bounds: {
            x: 0,
            y: 0,
            w: 300,
            h: 99
          }
        }, player);

        let flex = new RfLib.UI.Components.ContainerComponent({
          name: "objectiveInfo_flex",
          bounds: {
            x: 0,
            y: 0,
            w: 300,
            h: 99
          },
          padding: 5,
          background: {
            color: RfLib.UI_MENU_BG,
            alpha: RfLib.UI_MENU_BG_ALPHA,
            fill: mod.UIBgFill.Solid
          }
        }, screen);

        flex.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
          name: "objectiveInfo_amount",
          text: mod.Message("ui.objectiveInfo.amount", 0, 0),
          bounds: {
            x: 0,
            y: 0,
            w: 300,
            h: RfLib.UI_TEXT_LABEL_SMALL
          },
          size: RfLib.UI_TEXT_LABEL_SMALL,
          textAnchor: mod.UIAnchor.TopCenter
        }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p));

        flex.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
          name: "objectiveInfo_customLine1",
          text: mod.Message("rflib.replaceOnly"),
          bounds: {
            x: 0,
            y: 36,
            w: 300,
            h: RfLib.UI_TEXT_LABEL_SMALL
          },
          size: RfLib.UI_TEXT_LABEL_SMALL,
          textAnchor: mod.UIAnchor.TopCenter
        }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p));

        console.log("LINE1 DONE");

        flex.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
          name: "objectiveInfo_customLine2",
          text: mod.Message("rflib.replaceOnly"),
          bounds: {
            x: 0,
            y: 65,
            w: 300,
            h: RfLib.UI_TEXT
          },
          size: RfLib.UI_TEXT,
          textAnchor: mod.UIAnchor.TopCenter,
          hidden: true
        }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p));

        return screen;
      });

      if (createdScreen != null) createdScreen.open();
    });

    for (let i = 1; i <= parameters.objectiveCountTarget; i++) {
      Objectives.generateObjective();
    }

    updateObjectiveCountUi();
    objectiveRelevantPlayersLoop();
  }

  async function spawnAllyVehicles() {
    // Spawn transport vehicles: Always for all spawn points
    await doSpawnAllyVehicle(-1, NodeList.NODE_ALLY_VEHICLE_TRANSPORT_START, NodeList.NODE_ALLY_VEHICLE_TRANSPORT_END, Mission.AllyTransport);

    // Spawn light vehicles
    if (resolveRandomNoYes(Mission.parameters.lightVehiclesAlly) || Debug.SpawnMaxAllyVehicles) {
      let count = Math.ceil(Mission.parameters.playerCount / 4);
      await doSpawnAllyVehicle(count, NodeList.NODE_ALLY_VEHICLE_LIGHT_START, NodeList.NODE_ALLY_VEHICLE_LIGHT_END, Mission.AllyLightVehicles);
      Mission.parameters.runtime.allyVehiclesSpawned.light = count;
    }

    // Spawn heavy vehicles
    if (resolveRandomNoYes(Mission.parameters.heavyVehiclesAlly) || Debug.SpawnMaxAllyVehicles) {
      let count = RfLib.NumberUtil.randomInt(1, Math.ceil(Mission.parameters.playerCount / 4));
      await doSpawnAllyVehicle(count, NodeList.NODE_ALLY_VEHICLE_HEAVY_START, NodeList.NODE_ALLY_VEHICLE_HEAVY_END, Mission.AllyHeavyVehicles);
      Mission.parameters.runtime.allyVehiclesSpawned.heavy = count;
    }

    // Spawn helis
    let airVehicles = resolveVehicleWithTransport(Mission.parameters.airVehiclesAlly);
    Mission.parameters.runtime.allyVehiclesSpawned.airType = airVehicles;
    if (airVehicles > SettingVehiclesWithTransport.NO || Debug.SpawnMaxAllyVehicles) {
      let count = RfLib.NumberUtil.randomInt(1, airVehicles === SettingVehiclesWithTransport.ALL ? 2 : Math.ceil(Mission.parameters.playerCount / 4));
      await doSpawnAllyVehicle(count, NodeList.NODE_ALLY_VEHICLE_HELI_START, NodeList.NODE_ALLY_VEHICLE_HELI_END, Mission.AllyAttackHelis.concat(Mission.AllyTransportHelis));
      Mission.parameters.runtime.allyVehiclesSpawned.helis = count;
    }

    // Spawn planes
    if (airVehicles === SettingVehiclesWithTransport.ALL || Debug.SpawnMaxAllyVehicles) {
      let count = RfLib.NumberUtil.randomInt(0, Math.ceil(Mission.parameters.playerCount / 4));
      await doSpawnAllyVehicle(count, NodeList.NODE_ALLY_VEHICLE_PLANE_START, NodeList.NODE_ALLY_VEHICLE_PLANE_END, Mission.AllyPlanes);
      Mission.parameters.runtime.allyVehiclesSpawned.planes = count;
    }

    parameters.runtime.allyVehiclesSpawned.total = (parameters.runtime.allyVehiclesSpawned.light || 0) + (parameters.runtime.allyVehiclesSpawned.heavy || 0) + (parameters.runtime.allyVehiclesSpawned.helis || 0) + (parameters.runtime.allyVehiclesSpawned.planes || 0);
  }

  async function doSpawnAllyVehicle(count: number, spawnerStart: number, spawnerEnd: number, vehicleList: mod.VehicleList[]) {
    if (Debug.SpawnMaxAllyVehicles || count < 0) {
      count = spawnerEnd - spawnerStart + 1;
    }

    for (let i = spawnerStart; i <= spawnerEnd; i++) {
      let spawner = mod.GetVehicleSpawner(i);
      if (mod.GetObjId(spawner) != i) break; // No spawner found

      mod.SetVehicleSpawnerVehicleType(spawner, RfLib.Util.randomArrayEntry(vehicleList)!);
      mod.ForceVehicleSpawnerSpawn(spawner);

      count--;
      if (count == 0) break;

      await mod.Wait(0.1);
    }
  }

  export function createEnemyParameters(): Mission.EnemyParametersForObjective {
    let params: Mission.EnemyParametersForObjective = {
      vehicles: {
        allowLight: resolveVehicleWithTransport(parameters.lightVehiclesEnemy),
        allowHeavy: resolveRandomNoYes(parameters.heavyVehiclesEnemy),
        allowAir: resolveVehicleWithTransport(parameters.airVehiclesEnemy)
      },
      weightModifiers: {
        antiInfantry: 1.0,
        engineer: {
          antiTank: 0.5,
          antiAir: 1.0
        }
      }
    }

    // Increase antiTank for light & heavy vehicles
    params.weightModifiers.engineer.antiTank += (parameters.runtime.allyVehiclesSpawned.light || 0) * 0.1;
    params.weightModifiers.engineer.antiTank += (parameters.runtime.allyVehiclesSpawned.heavy || 0) * 0.25;

    // Increase antiAir for air vehicles
    params.weightModifiers.engineer.antiAir += (parameters.runtime.allyVehiclesSpawned.helis || 0) * (parameters.runtime.allyVehiclesSpawned.airType === SettingVehiclesWithTransport.ALL ? 0.15 : 0.05);
    params.weightModifiers.engineer.antiAir += (parameters.runtime.allyVehiclesSpawned.planes || 0) * 0.2;

    // Reduce antiInfantry based on ratio between players and vehicles
    if (parameters.runtime.allyVehiclesSpawned.total != null && parameters.runtime.allyVehiclesSpawned.total > 0) {
      // Ratio of vehicles to players between 0 and 1
      // If you have as many (or more) vehicles as players, ratio will be 1.0 and therefore infantryweight will be 0
      let ratio = RfLib.NumberUtil.clampNumber((parameters.runtime.allyVehiclesSpawned.total) / parameters.playerCount, 0.0, 1.0);
      params.weightModifiers.antiInfantry = 1.0 - ratio;
    }

    return params;
  }

  export function onObjectiveCleared() {
    let clearedMissionCount = missionObjectives.filter(e => e.isCleared()).length;
    updateObjectiveCountUi();

    // Check if all objectives have been cleared and end mission if so
    if (clearedMissionCount >= missionObjectives.length) {
      mod.EndGameMode(mod.GetTeam(1));
    }
  }

  export function updateObjectiveCountUi(){
    let clearedMissionCount = missionObjectives.filter(e => e.isCleared()).length;

    // Update object amount info
    Util.doForAllHumanPlayers(player => {
      let comp = RfLib.UI.getComponent<RfLib.UI.Components.TextComponent>("objectiveInfo_amount", player);
      if (comp) {
        comp.setText(mod.Message("ui.objectiveInfo.amount", clearedMissionCount, missionObjectives.length));
      }
    });

  }

  export function updateInfoTextForObjective(objective: Objectives.MissionObjectives.MissionObjective, firstLine: mod.Message, secondLine?: mod.Message) {
    let key = objective.getKey();
    objectiveInfoTexts[key] = {
      first: firstLine,
      second: secondLine
    };

    Util.doForAllHumanPlayers(player => {
      if (relevantObjectivePerPlayer[mod.GetObjId(player)] === key) {
        updateObjectiveTextFor(player, firstLine, secondLine);
      }
    });
  }

  export function updateObjectiveTextFor(player: mod.Player, firstLine: mod.Message, secondLine: mod.Message | undefined) {
    RfLib.UI.getComponent<RfLib.UI.Components.TextComponent>("objectiveInfo_customLine1", player)?.setText(firstLine);

    if (secondLine != null) {
      let comp = RfLib.UI.getComponent<RfLib.UI.Components.TextComponent>("objectiveInfo_customLine2", player);
      comp?.setText(secondLine);
      comp?.setHidden(false);

      RfLib.UI.getComponent<RfLib.UI.Components.TextComponent>("objectiveInfo_flex", player)?.setBounds({ h: 99 });
    } else {
      let comp = RfLib.UI.getComponent<RfLib.UI.Components.TextComponent>("objectiveInfo_customLine2", player);
      comp?.setText(mod.Message("rflib.replaceOnly"));
      comp?.setHidden(true);

      RfLib.UI.getComponent<RfLib.UI.Components.TextComponent>("objectiveInfo_flex", player)?.setBounds({ h: 80 });
    }
  }

  async function objectiveRelevantPlayersLoop() {
    Util.doForAllHumanPlayers((player) => {
      let pos = mod.GetSoldierState(player, mod.SoldierStateVector.GetPosition);

      // Get info of closest objective
      let closestObjectiveIndex = -1;
      let closestDistance = null;
      let relevantObjectives = missionObjectives.filter(e => !e.isCleared());
      for (let i = 0; i < relevantObjectives.length; i++) {
        let distance = mod.DistanceBetween(missionObjectives[i].getPos(), pos);
        if (closestDistance == null || distance < closestDistance) {
          closestDistance = distance;
          closestObjectiveIndex = i;
        }

        if (closestObjectiveIndex >= 0) {
          let key = missionObjectives[closestObjectiveIndex].getKey();
          if (Mission.relevantObjectivePerPlayer[mod.GetObjId(player)] !== key) {
            Mission.relevantObjectivePerPlayer[mod.GetObjId(player)] = key;
            if (objectiveInfoTexts[key] != null) {
              updateObjectiveTextFor(player, objectiveInfoTexts[key].first, objectiveInfoTexts[key].second);
            }
          }
        }
      }
    });
    await mod.Wait(5);
    objectiveRelevantPlayersLoop();
  }

  function doForNearbySoldiers(sourcePosition: mod.Vector, range: number, func: (soldier: AI.Enemy.SoldierBase) => void) {
    for (let soldier of Object.values(globalEnemyList)) {
      if (mod.DistanceBetween(mod.GetSoldierState(soldier.getPlayer(), mod.SoldierStateVector.GetPosition), sourcePosition) <= range) {
        func(soldier);
      }
    }
  }

  export function alertNearbyEnemiesToPlayer(sourcePosition: mod.Vector, range: number, target: mod.Player) {
    doForNearbySoldiers(sourcePosition, range, soldier => soldier.alertToPlayer(target));
  }

  export function alertNearbyEnemiesToPosition(sourcePosition: mod.Vector, range: number, target: mod.Vector) {
    doForNearbySoldiers(sourcePosition, range, soldier => soldier.alertToPosition(target));
  }
}

namespace AI {

  export namespace Equipment {
    /**
     * Entries of mod.Weapons with available configuration
     */
    enum AvailableWeapons {
      Sidearm_P18,
      Carbine_M4A1,
      AssaultRifle_M433,
      LMG_M_60,
      SMG_PW7A2,
      Sniper_M2010_ESR
    }

    export type WeaponName = string;
    export type WeaponConfigurationStruct = {
      [key in AvailableWeapons]: {
        [weaponClass in Mission.SettingDifficulty]: WeaponConfiguration
      }
    }

    export interface WeaponConfiguration {
      weapon: mod.Weapons,
      package: mod.WeaponPackage
    }

    const WeaponConfigurations: WeaponConfigurationStruct = {
      [AvailableWeapons.Sidearm_P18]: {
        [Mission.SettingDifficulty.EASY]: {
          weapon: mod.Weapons.Sidearm_P18,
          package: createWeaponPackage([mod.WeaponAttachments.Scope_Iron_Sights, mod.WeaponAttachments.Muzzle_Single_port_Brake])
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          weapon: mod.Weapons.Sidearm_P18,
          package: createWeaponPackage([mod.WeaponAttachments.Scope_R_MR_100x, mod.WeaponAttachments.Ammo_Tungsten_Core, mod.WeaponAttachments.Bottom_5_mW_Red, mod.WeaponAttachments.Barrel_39_Pencil])
        },
        [Mission.SettingDifficulty.HARD]: {
          weapon: mod.Weapons.Sidearm_P18,
          package: createWeaponPackage([mod.WeaponAttachments.Scope_R_MR_100x, mod.WeaponAttachments.Ammo_Frangible, mod.WeaponAttachments.Bottom_50_mW_Green, mod.WeaponAttachments.Barrel_39_Pencil, mod.WeaponAttachments.Muzzle_Standard_Suppressor, mod.WeaponAttachments.Ergonomic_Improved_Mag_Catch])
        }
      },
      [AvailableWeapons.Carbine_M4A1]: {
        [Mission.SettingDifficulty.EASY]: {
          weapon: mod.Weapons.Carbine_M4A1,
          package: createWeaponPackage([mod.WeaponAttachments.Scope_RO_S_125x, mod.WeaponAttachments.Ergonomic_Magwell_Flare])
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          weapon: mod.Weapons.Carbine_M4A1,
          package: createWeaponPackage([mod.WeaponAttachments.Scope_Mini_Flex_100x, mod.WeaponAttachments.Bottom_Alloy_Vertical, mod.WeaponAttachments.Magazine_36rnd_Magazine, mod.WeaponAttachments.Ammo_Hollow_Point, mod.WeaponAttachments.Barrel_115_Commando, mod.WeaponAttachments.Muzzle_Flash_Hider, mod.WeaponAttachments.Top_5_mW_Green])
        },
        [Mission.SettingDifficulty.HARD]: {
          weapon: mod.Weapons.Carbine_M4A1,
          package: createWeaponPackage([mod.WeaponAttachments.Scope_R4T_200x, mod.WeaponAttachments.Scope_Canted_Iron_Sights, mod.WeaponAttachments.Ergonomic_Improved_Mag_Catch, mod.WeaponAttachments.Ammo_Polymer_Case, mod.WeaponAttachments.Magazine_30rnd_Fast_Mag, mod.WeaponAttachments.Bottom_6H64_Vertical, mod.WeaponAttachments.Barrel_125_Fluted, mod.WeaponAttachments.Muzzle_Standard_Suppressor, mod.WeaponAttachments.Top_5_mW_Green])
        }
      },
      [AvailableWeapons.AssaultRifle_M433]: {
        [Mission.SettingDifficulty.EASY]: {
          weapon: mod.Weapons.AssaultRifle_M433,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Flash_Hider, mod.WeaponAttachments.Magazine_20rnd_Fast_Mag, mod.WeaponAttachments.Ergonomic_Magwell_Flare, mod.WeaponAttachments.Scope_SU_123_150x])
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          weapon: mod.Weapons.AssaultRifle_M433,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Standard_Suppressor, mod.WeaponAttachments.Barrel_145_Standard, mod.WeaponAttachments.Bottom_Alloy_Vertical, mod.WeaponAttachments.Magazine_30rnd_Fast_Mag, mod.WeaponAttachments.Ammo_FMJ, mod.WeaponAttachments.Scope_1p87_150x, mod.WeaponAttachments.Top_5_mW_Red])
        },
        [Mission.SettingDifficulty.HARD]: {
          weapon: mod.Weapons.AssaultRifle_M433,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Lightened_Suppressor, mod.WeaponAttachments.Barrel_165_Fluted, mod.WeaponAttachments.Magazine_30rnd_Fast_Mag, mod.WeaponAttachments.Ammo_Frangible, mod.WeaponAttachments.Ergonomic_Match_Trigger, mod.WeaponAttachments.Scope_CCO_200x])
        }
      },
      [AvailableWeapons.SMG_PW7A2]: {
        [Mission.SettingDifficulty.EASY]: {
          weapon: mod.Weapons.SMG_PW7A2,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Flash_Hider, mod.WeaponAttachments.Left_Flashlight, mod.WeaponAttachments.Scope_Iron_Sights])
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          weapon: mod.Weapons.SMG_PW7A2,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Flash_Hider, mod.WeaponAttachments.Right_5_mW_Red, mod.WeaponAttachments.Magazine_30rnd_Fast_Mag, mod.WeaponAttachments.Ergonomic_Improved_Mag_Catch, mod.WeaponAttachments.Scope_Mini_Flex_100x])
        },
        [Mission.SettingDifficulty.HARD]: {
          weapon: mod.Weapons.SMG_PW7A2,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_CQB_Suppressor, mod.WeaponAttachments.Bottom_Compact_Handstop, mod.WeaponAttachments.Magazine_20rnd_Magazine, mod.WeaponAttachments.Ammo_Frangible, mod.WeaponAttachments.Ergonomic_Improved_Mag_Catch, mod.WeaponAttachments.Scope_Mini_Flex_100x, mod.WeaponAttachments.Right_120_mW_Blue])
        }
      },
      [AvailableWeapons.LMG_M_60]: {
        [Mission.SettingDifficulty.EASY]: {
          weapon: mod.Weapons.LMG_M_60,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Flash_Hider, mod.WeaponAttachments.Bottom_Bipod, mod.WeaponAttachments.Scope_SU_123_150x])
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          weapon: mod.Weapons.LMG_M_60,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Compensated_Brake, mod.WeaponAttachments.Barrel_22_E3_Long, mod.WeaponAttachments.Bottom_Bipod, mod.WeaponAttachments.Ammo_FMJ, mod.WeaponAttachments.Scope_Baker_300x])
        },
        [Mission.SettingDifficulty.HARD]: {
          weapon: mod.Weapons.LMG_M_60,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Lightened_Suppressor, mod.WeaponAttachments.Barrel_17_Fluted, mod.WeaponAttachments.Bottom_Folding_Stubby, mod.WeaponAttachments.Magazine_50rnd_Loose_Belt, mod.WeaponAttachments.Ammo_Hollow_Point, mod.WeaponAttachments.Scope_CCO_200x])
        }
      },
      [AvailableWeapons.Sniper_M2010_ESR]: {
        [Mission.SettingDifficulty.EASY]: {
          weapon: mod.Weapons.Sniper_M2010_ESR,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Flash_Hider, mod.WeaponAttachments.Bottom_Low_Profile_Stubby, mod.WeaponAttachments.Scope_PVQ_31_400x])
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          weapon: mod.Weapons.Sniper_M2010_ESR,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Standard_Suppressor, mod.WeaponAttachments.Barrel_24_Fluted, mod.WeaponAttachments.Bottom_Full_Angled, mod.WeaponAttachments.Ammo_Match_Grade, mod.WeaponAttachments.Scope_S_VPS_600x])
        },
        [Mission.SettingDifficulty.HARD]: {
          weapon: mod.Weapons.Sniper_M2010_ESR,
          package: createWeaponPackage([mod.WeaponAttachments.Muzzle_Lightened_Suppressor, mod.WeaponAttachments.Barrel_26_Carbon, mod.WeaponAttachments.Left_Range_Finder, mod.WeaponAttachments.Bottom_Bipod, mod.WeaponAttachments.Magazine_8rnd_Magazine, mod.WeaponAttachments.Ammo_Match_Grade, mod.WeaponAttachments.Ergonomic_DLC_Bolt, mod.WeaponAttachments.Scope_R_VPS_1000x])
        }
      },
    }

    function createWeaponPackage(attachments: mod.WeaponAttachments[]): mod.WeaponPackage {
      let wp = mod.CreateNewWeaponPackage();
      for (let attach of attachments) {
        mod.AddAttachmentToWeaponPackage(attach, wp);
      }
      return wp;
    }

    export interface SoldierConfiguration {
      class: mod.SoldierClass,
      primaries: WeaponConfiguration[],
      sidearms: WeaponConfiguration[],
      throwables: mod.Gadgets[],
      gadgetOne: mod.Gadgets[],
      gadgetTwo: mod.Gadgets[]
    }

    export type SoldierConfigurationName = "default";
    const SoldierConfigurations: { [key in RfLib.ModUtil.SoldierClass]: { [key in Mission.SettingDifficulty]: { [key in SoldierConfigurationName]?: SoldierConfiguration } } } = {
      [RfLib.ModUtil.SoldierClass.Assault]: {
        [Mission.SettingDifficulty.EASY]: {
          "default": {
            class: mod.SoldierClass.Assault,
            primaries: [WeaponConfigurations[AvailableWeapons.Carbine_M4A1][Mission.SettingDifficulty.EASY]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.EASY]],
            gadgetOne: [mod.Gadgets.Misc_Assault_Ladder],
            gadgetTwo: [mod.Gadgets.Launcher_Breaching_Projectile],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Stun_Grenade, mod.Gadgets.Throwable_Flash_Grenade]
          }
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          "default": {
            class: mod.SoldierClass.Assault,
            primaries: [WeaponConfigurations[AvailableWeapons.AssaultRifle_M433][Mission.SettingDifficulty.MEDIUM]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.MEDIUM]],
            gadgetOne: [mod.Gadgets.Misc_Assault_Ladder],
            gadgetTwo: [mod.Gadgets.Launcher_Thermobaric_Grenade],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Stun_Grenade]
          }
        },
        [Mission.SettingDifficulty.HARD]: {
          "default": {
            class: mod.SoldierClass.Assault,
            primaries: [WeaponConfigurations[AvailableWeapons.AssaultRifle_M433][Mission.SettingDifficulty.HARD]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.HARD]],
            gadgetOne: [mod.Gadgets.Misc_Assault_Ladder],
            gadgetTwo: [mod.Gadgets.Launcher_High_Explosive],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Stun_Grenade]
          }
        }
      },
      [RfLib.ModUtil.SoldierClass.Engineer]: {
        [Mission.SettingDifficulty.EASY]: {
          "default": {
            class: mod.SoldierClass.Engineer,
            primaries: [WeaponConfigurations[AvailableWeapons.SMG_PW7A2][Mission.SettingDifficulty.EASY]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.EASY]],
            gadgetOne: [mod.Gadgets.Launcher_Auto_Guided],
            gadgetTwo: [mod.Gadgets.Misc_Tripwire_Sensor_AV_Mine],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Mini_Frag_Grenade]
          }
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          "default": {
            class: mod.SoldierClass.Engineer,
            primaries: [WeaponConfigurations[AvailableWeapons.SMG_PW7A2][Mission.SettingDifficulty.MEDIUM]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.MEDIUM]],
            gadgetOne: [mod.Gadgets.Launcher_Aim_Guided],
            gadgetTwo: [mod.Gadgets.Misc_Anti_Vehicle_Mine],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Anti_Vehicle_Grenade]
          }
        },
        [Mission.SettingDifficulty.HARD]: {
          "default": {
            class: mod.SoldierClass.Engineer,
            primaries: [WeaponConfigurations[AvailableWeapons.SMG_PW7A2][Mission.SettingDifficulty.HARD]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.HARD]],
            gadgetOne: [mod.Gadgets.Launcher_Unguided_Rocket],
            gadgetTwo: [mod.Gadgets.Misc_Acoustic_Sensor_AV_Mine],
            throwables: [mod.Gadgets.Throwable_Anti_Vehicle_Grenade]
          }
        }
      },
      [RfLib.ModUtil.SoldierClass.Support]: {
        [Mission.SettingDifficulty.EASY]: {
          "default": {
            class: mod.SoldierClass.Support,
            primaries: [WeaponConfigurations[AvailableWeapons.SMG_PW7A2][Mission.SettingDifficulty.EASY]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.EASY]],
            gadgetOne: [mod.Gadgets.Launcher_Smoke_Grenade],
            gadgetTwo: [mod.Gadgets.Deployable_Cover],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Smoke_Grenade]
          }
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          "default": {
            class: mod.SoldierClass.Support,
            primaries: [WeaponConfigurations[AvailableWeapons.LMG_M_60][Mission.SettingDifficulty.EASY]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.MEDIUM]],
            gadgetOne: [mod.Gadgets.Deployable_Grenade_Intercept_System, mod.Gadgets.Deployable_Missile_Intercept_System],
            gadgetTwo: [mod.Gadgets.Launcher_Smoke_Grenade, mod.Gadgets.Deployable_Cover],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade, mod.Gadgets.Throwable_Smoke_Grenade]
          }
        },
        [Mission.SettingDifficulty.HARD]: {
          "default": {
            class: mod.SoldierClass.Support,
            primaries: [WeaponConfigurations[AvailableWeapons.LMG_M_60][Mission.SettingDifficulty.MEDIUM]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.HARD]],
            gadgetOne: [mod.Gadgets.Deployable_Portable_Mortar, mod.Gadgets.Deployable_Missile_Intercept_System],
            gadgetTwo: [mod.Gadgets.Launcher_Incendiary_Airburst, mod.Gadgets.Deployable_Cover],
            throwables: [mod.Gadgets.Throwable_Incendiary_Grenade, mod.Gadgets.Throwable_Smoke_Grenade]
          }
        }
      },
      [RfLib.ModUtil.SoldierClass.Recon]: {
        [Mission.SettingDifficulty.EASY]: {
          "default": {
            class: mod.SoldierClass.Recon,
            primaries: [WeaponConfigurations[AvailableWeapons.Sniper_M2010_ESR][Mission.SettingDifficulty.EASY]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.EASY]],
            gadgetOne: [mod.Gadgets.Misc_Laser_Designator],
            gadgetTwo: [mod.Gadgets.Misc_Anti_Personnel_Mine],
            throwables: [mod.Gadgets.Throwable_Fragmentation_Grenade]
          }
        },
        [Mission.SettingDifficulty.MEDIUM]: {
          "default": {
            class: mod.SoldierClass.Recon,
            primaries: [WeaponConfigurations[AvailableWeapons.Sniper_M2010_ESR][Mission.SettingDifficulty.MEDIUM]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.MEDIUM]],
            gadgetOne: [mod.Gadgets.Misc_Laser_Designator, mod.Gadgets.Deployable_Recon_Drone],
            gadgetTwo: [mod.Gadgets.Misc_Tracer_Dart, mod.Gadgets.Misc_Demolition_Charge, mod.Gadgets.Misc_Anti_Personnel_Mine],
            throwables: [mod.Gadgets.Throwable_Proximity_Detector, mod.Gadgets.Throwable_Throwing_Knife]
          }
        },
        [Mission.SettingDifficulty.HARD]: {
          "default": {
            class: mod.SoldierClass.Recon,
            primaries: [WeaponConfigurations[AvailableWeapons.Sniper_M2010_ESR][Mission.SettingDifficulty.HARD]],
            sidearms: [WeaponConfigurations[AvailableWeapons.Sidearm_P18][Mission.SettingDifficulty.HARD]],
            gadgetOne: [mod.Gadgets.Misc_Laser_Designator, mod.Gadgets.Deployable_Recon_Drone],
            gadgetTwo: [mod.Gadgets.Misc_Sniper_Decoy],
            throwables: [mod.Gadgets.Throwable_Proximity_Detector]
          }
        }
      }
    }


    export function assignSoldierConfiguration(player: mod.Player, key: SoldierConfigurationName) {
      mod.RemoveEquipment(player, mod.InventorySlots.PrimaryWeapon);
      mod.RemoveEquipment(player, mod.InventorySlots.SecondaryWeapon);
      mod.RemoveEquipment(player, mod.InventorySlots.GadgetOne);
      mod.RemoveEquipment(player, mod.InventorySlots.GadgetTwo);
      mod.RemoveEquipment(player, mod.InventorySlots.Throwable);

      let config = SoldierConfigurations[RfLib.ModUtil.getPlayerClass(player)][Mission.parameters.enemyDifficulty][key];
      if (config == null) {
        RfLib.Log.log("Unable to assing soldier configuration \#, not found for class \#", key, mod.SoldierClass[RfLib.ModUtil.getPlayerClass(player)]);
        return;
      }

      let primary = RfLib.Util.randomArrayEntry(config.primaries);
      mod.AddEquipment(player, primary!.weapon, primary!.package, mod.InventorySlots.PrimaryWeapon);

      let sidearm = RfLib.Util.randomArrayEntry(config.sidearms);
      mod.AddEquipment(player, sidearm!.weapon, sidearm!.package, mod.InventorySlots.SecondaryWeapon);

      mod.AddEquipment(player, RfLib.Util.randomArrayEntry(config.gadgetOne)!, mod.InventorySlots.GadgetOne);
      mod.AddEquipment(player, RfLib.Util.randomArrayEntry(config.gadgetTwo)!, mod.InventorySlots.GadgetTwo);
      mod.AddEquipment(player, RfLib.Util.randomArrayEntry(config.throwables)!, mod.InventorySlots.Throwable);
    }
  }


  export namespace Enemy {

    export enum TaskType {
      IDLE, DEFEND, PATROL, INVESTIGATE, ATTACK, TRAVEL
    }
    export interface Task {
      type: TaskType
    }
    export interface TaskIdle {
      type: TaskType.IDLE
    }
    export interface TaskDefend extends Task {
      type: TaskType.DEFEND,
      position: mod.Vector,
      maxDistance?: number
    }
    export interface TaskPatrol extends Task {
      type: TaskType.PATROL,
      points: mod.Vector[],
      currentPoint: number
    }
    export interface TaskInvestigate extends Task {
      type: TaskType.INVESTIGATE,
      position: mod.Vector,
      target: boolean
    }
    export interface TaskAttack extends Task {
      type: TaskType.ATTACK,
      target: mod.Player
    }
    export interface TaskTravel extends Task {
      type: TaskType.TRAVEL,
      position: mod.Vector
    }
    export enum Type {
      POPULATION, REINFORCMENT
    }

    export abstract class SoldierBase {
      private aggressivity: Aggressivity = Aggressivity.DEFENSIVE;
      private enemyType: Type = Type.POPULATION;
      private populationSpawnerType?: Objectives.AISpawnerType;
      private isCrew: boolean;

      private id: number;
      private player: mod.Player;
      private baseTask: Task;
      private currentTask?: Task;

      constructor(forPlayer: mod.Player, enemyType: Type, spawnerType?: Objectives.AISpawnerType, isCrew?: boolean) {
        this.player = forPlayer;
        this.id = mod.GetObjId(forPlayer);
        this.enemyType = enemyType;
        this.populationSpawnerType = spawnerType;
        this.isCrew = isCrew || false;

        this.baseTask = { type: TaskType.IDLE } as TaskIdle;

        RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Enemy created; ", { key: this.id, type: enemyType, populationSpawnerType: spawnerType });
      }

      setAggressivity(aggressivity: Aggressivity) {
        this.aggressivity = aggressivity;
      }

      getAggressivity(): Aggressivity {
        return this.aggressivity;
      }

      getId() {
        return this.id;
      }

      getPlayer() {
        return this.player;
      }

      getPosition() {
        return mod.GetSoldierState(this.player, mod.SoldierStateVector.GetPosition);
      }

      getType() {
        return this.enemyType;
      }

      getSpawnerType() {
        return this.populationSpawnerType;
      }

      getIsCrew() {
        return this.isCrew;
      }

      setBaseTask(task: Task) {
        this.baseTask = task;

        // The inital base task is not set as currentTask, so setting basetask for the first time instantly triggers it
        if (this.currentTask == null) {
          this.currentTask = this.baseTask;
          this.runCurrentTask();
        }
      }

      setTask(task: Task) {
        this.currentTask = task;
        this.runCurrentTask();
      }

      assignConfiguration(equipment: AI.Equipment.SoldierConfigurationName) {
        AI.Equipment.assignSoldierConfiguration(this.player, equipment);
      }

      getDefaultDefenseDistance() {
        if (!this.populationSpawnerType) return 50;
        if (this.isCrew) return 50;

        return Objectives.SpawnTypeConfiguration[this.populationSpawnerType].defenseDistance;
      }

      runCurrentTask() {
        if (this.currentTask == null) return;
        RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Running task \#; parameters: \#", this.id, TaskType[this.currentTask.type], this.currentTask);

        switch (this.currentTask.type) {
          case TaskType.IDLE:
            mod.AIIdleBehavior(this.player);
            mod.AISetMoveSpeed(this.player, mod.MoveSpeed.Walk);
            break;
          case TaskType.DEFEND:
            if (RfLib.Util.mustBe<TaskDefend>(this.currentTask)) {
              mod.AIDefendPositionBehavior(this.player, this.currentTask.position, 0, this.currentTask.maxDistance != null ? this.currentTask.maxDistance : this.getDefaultDefenseDistance());
              mod.AISetMoveSpeed(this.player, mod.MoveSpeed.Patrol);
            }
            break;
          case TaskType.PATROL:
            if (RfLib.Util.mustBe<TaskPatrol>(this.currentTask)) {
              mod.AIValidatedMoveToBehavior(this.player, this.currentTask.points[this.currentTask.currentPoint]);
              mod.AISetMoveSpeed(this.player, mod.MoveSpeed.Patrol);
            }
            break;
          case TaskType.INVESTIGATE:
            if (RfLib.Util.mustBe<TaskInvestigate>(this.currentTask)) {
              mod.AISetFocusPoint(this.player, this.currentTask.position, this.currentTask.target);

              if (this.aggressivity >= Aggressivity.NEUTRAL) {
                mod.AILOSMoveToBehavior(this.player, this.currentTask.position);
                mod.AISetMoveSpeed(this.player, mod.MoveSpeed.InvestigateRun);
              } else {
                mod.AILOSMoveToBehavior(this.player, this.currentTask.position);
                mod.AISetMoveSpeed(this.player, mod.MoveSpeed.InvestigateWalk);
              }
            }
            break;
          case TaskType.ATTACK:
            if (RfLib.Util.mustBe<TaskAttack>(this.currentTask)) {
              if (this.aggressivity >= Aggressivity.OFFENSIVE) {
                mod.AISetTarget(this.player, this.currentTask.target);
                mod.AILOSMoveToBehavior(this.player, mod.GetSoldierState(this.currentTask.target, mod.SoldierStateVector.GetPosition));
                mod.AISetMoveSpeed(this.player, this.aggressivity == Aggressivity.RUSHER ? mod.MoveSpeed.Run : mod.MoveSpeed.InvestigateRun);
              } else {
                mod.AISetFocusPoint(this.player, mod.GetSoldierState(this.currentTask.target, mod.SoldierStateVector.GetPosition), true);
                mod.AIDefendPositionBehavior(this.player, mod.GetSoldierState(this.player, mod.SoldierStateVector.GetPosition), 0, this.getDefaultDefenseDistance());
              }
            }
            break;
          case TaskType.TRAVEL:
            if (RfLib.Util.mustBe<TaskTravel>(this.currentTask)) {
              mod.AILOSMoveToBehavior(this.player, this.currentTask.position);
              mod.AISetMoveSpeed(this.player, mod.MoveSpeed.Sprint);
            }
            break;

          default:
            this.currentTask.type satisfies never;
        }
      }

      alertToPlayer(target: mod.Player) {
        RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Alerted to player: \#", this.id, mod.GetObjId(target));
        let taskConfig: TaskAttack = {
          target: target,
          type: TaskType.ATTACK
        }
        this.setTask(taskConfig);
      }

      alertToPosition(target: mod.Vector) {
        RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Alerted to position: \#", this.id, RfLib.ModUtil.fromVector(target));
        let taskConfig: TaskInvestigate = {
          position: target,
          target: true,
          type: TaskType.INVESTIGATE
        }
        this.setTask(taskConfig);
      }

      OnHumanDeath(player: mod.Player) {
        if (RfLib.Util.typeGuard<TaskAttack, Task>(this.currentTask, e => e.type === TaskType.ATTACK)) {
          if (mod.Equals(this.currentTask.target, player)) {
            RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Attack target has died, reverting to baseTask", this.id);
            this.setTask(this.baseTask!);
          }
        }
      }

      OnDeath(fromPlayer: mod.Player) {
        Mission.alertNearbyEnemiesToPlayer(mod.GetSoldierState(this.player, mod.SoldierStateVector.GetPosition), 25, fromPlayer);
      }

      OnDamage(fromPlayer: mod.Player) {
        Mission.alertNearbyEnemiesToPlayer(mod.GetSoldierState(this.player, mod.SoldierStateVector.GetPosition), 50, fromPlayer);
      }

      OnMoveToSucceeded() {
        RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: MoveTo Succeeded", this.id);

        // Patrol task
        if (RfLib.Util.typeGuard<TaskPatrol, Task>(this.currentTask, e => e.type === TaskType.PATROL)) {
          this.currentTask.currentPoint = (this.currentTask.currentPoint >= this.currentTask.points.length - 1) ? 0 : this.currentTask.currentPoint + 1;
          mod.AIValidatedMoveToBehavior(this.player, this.currentTask.points[this.currentTask.currentPoint]);
          RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Patrol in progress, continuing to \#", this.id, this.currentTask.currentPoint);
        }

        // Investigate task
        if (RfLib.Util.typeGuard<TaskInvestigate, Task>(this.currentTask, e => e.type === TaskType.INVESTIGATE)) {
          RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Investigation succeeded, reverting to baseTask", this.id);
          this.setTask(this.baseTask);
        }

        // Travel task
        if (RfLib.Util.typeGuard<TaskTravel, Task>(this.currentTask, e => e.type === TaskType.TRAVEL)) {
          if (this.baseTask.type === TaskType.INVESTIGATE) {
            RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Travelling base-task succeeded, continuing to investigation", this.id);
            this.setBaseTask({
              type: TaskType.INVESTIGATE,
              position: this.currentTask.position,
              target: false
            } as TaskInvestigate);
          } else {
            RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Travelling base-task succeeded, reverting to baseTask", this.id);
          }

          this.setTask(this.baseTask);
        }

      }

      OnMoveToFailed() {
        RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Failed MoveTo", this.id);

        if (RfLib.Util.typeGuard<TaskPatrol, Task>(this.currentTask, e => e.type === TaskType.PATROL)) {
          this.currentTask.currentPoint = RfLib.NumberUtil.randomInt(0, this.currentTask.points.length - 1);
          mod.AIValidatedMoveToBehavior(this.player, this.currentTask.points[this.currentTask.currentPoint]);
          RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Patrol in progress, continuing to \#", this.id, this.currentTask.currentPoint);
        }

        // Investigate task
        if (RfLib.Util.typeGuard<TaskInvestigate, Task>(this.currentTask, e => e.type === TaskType.INVESTIGATE)) {
          RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Investigation aborted, reverting to baseTask", this.id);
          this.setTask(this.baseTask);
        }

        // Travel task
        if (RfLib.Util.typeGuard<TaskTravel, Task>(this.currentTask, e => e.type === TaskType.TRAVEL)) {
          RfLib.Log.log(Debug.Log.EnemyBehaviour, "\#: Travel aborted, reverting to baseTask", this.id);
          this.setTask(this.baseTask);
        }
      }
    }

    export class DefaultSoldier extends SoldierBase {
    }

  }
}

// #region Events

// Triggered on main gamemode start/end. Useful for game start setup and cleanup.
export async function OnGameModeStarted() {
  // Enable setup screen interaction point
  let openMenuPoint: mod.InteractPoint = mod.GetInteractPoint(NodeList.NODE_OPEN_SETUP);
  mod.EnableInteractPoint(openMenuPoint, true);


}

export function OnPlayerInteract(eventPlayer: mod.Player, eventInteractPoint: mod.InteractPoint): void {
  let id = mod.GetObjId(eventInteractPoint);

  if (id == NodeList.NODE_OPEN_SETUP) {
    let createdScreen = RfLib.UI.getOrConstructScreen("setup", eventPlayer, () => {
      let screen = new RfLib.UI.Screens.FullmenuScreen({
        name: "setup",
        anchor: mod.UIAnchor.TopLeft,
        title: mod.Message("ui.setup.title")
      }, eventPlayer);
      screen.setOpenCondition(() => {
        return !Mission.started;
      });

      // Left container
      let leftside = new RfLib.UI.Components.ContainerComponent({
        name: "setup_leftside",
        bounds: {
          x: 0,
          y: 60,
          w: screen.innerSize().w / 3 - 100,
          h: screen.innerSize().h - 200
        },
        flex: {
          gap: RfLib.UI_TEXT / 2
        }
      }, screen);

      leftside.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
        name: "setup_title_setting",
        text: mod.Message("ui.setup.settingTitle"),
        bounds: {
          x: 0,
          y: 0,
          w: 0,
          h: RfLib.UI_TEXT_SUBTITLE + (RfLib.UI_TEXT_SUBTITLE / 4)
        },
        size: RfLib.UI_TEXT_SUBTITLE
      }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.NumberInputComponentConfigurationPartial>({
        name: "setup_playercount",
        bounds: {
          x: 0,
          y: 0,
          w: RfLib.UI_TEXT_LABEL * 3,
          h: RfLib.UI_TEXT_LABEL
        },
        initialValue: 1,
        upperLimit: 8,
        lowerLimit: 1,
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.playercount")
        }
      }, (c, s, p) => new RfLib.UI.Components.NumberInputComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.NumberInputComponentConfigurationPartial>({
        name: "setup_objectivecount",
        bounds: {
          x: 0,
          y: 0,
          w: RfLib.UI_TEXT_LABEL * 3,
          h: RfLib.UI_TEXT_LABEL
        },
        initialValue: 1,
        upperLimit: 4,
        lowerLimit: 1,
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.objectivecount")
        }
      }, (c, s, p) => new RfLib.UI.Components.NumberInputComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_objective_difficulty",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["easy", "medium", "hard"],
        initialValue: 1,
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.objectiveDifficulty")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_enemy_difficulty",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        initialValue: 1,
        options: ["easy", "medium", "hard"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.enemyDifficulty")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
        name: "setup_title_ally",
        text: mod.Message("ui.setup.allyTitle"),
        bounds: {
          x: 0,
          y: 0,
          w: 200,
          h: RfLib.UI_TEXT_SUBTITLE + (RfLib.UI_TEXT_SUBTITLE / 4)
        },
        size: RfLib.UI_TEXT_SUBTITLE
      }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_lightVehicles",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["random", "no", "yes"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.lightVehicles")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_heavyVehicles",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["random", "no", "yes"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.heavyVehicles")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      leftside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_airVehicles",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["random", "no", "transport", "all"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.airVehicles")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      // Middle container
      let middleside = new RfLib.UI.Components.ContainerComponent({
        name: "setup_middleside",
        anchor: mod.UIAnchor.TopCenter,
        bounds: {
          x: 0,
          y: 60,
          w: screen.innerSize().w / 3 - 100,
          h: screen.innerSize().h - 200
        },
        flex: {
          gap: RfLib.UI_TEXT / 2
        }
      }, screen);

      middleside.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
        name: "setup_title_enemy",
        text: mod.Message("ui.setup.enemyTitle"),
        bounds: {
          x: 0,
          y: 0,
          w: 0,
          h: RfLib.UI_TEXT_SUBTITLE + (RfLib.UI_TEXT_SUBTITLE / 4)
        },
        size: RfLib.UI_TEXT_SUBTITLE
      }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p))

      middleside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_lightVehicles_enemy",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["random", "no", "transport", "all"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.lightVehicles")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      middleside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_heavyVehicles_enemy",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["random", "no", "yes"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.heavyVehicles")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      middleside.addChild<RfLib.UI.Components.EnumInputComponentConfigurationPartial>({
        name: "setup_airVehicles_enemy",
        bounds: {
          x: 0,
          y: 0,
          w: 250,
          h: RfLib.UI_TEXT_LABEL
        },
        options: ["random", "no", "transport", "all"],
        displayType: RfLib.UI.Components.NumberInputComponentDisplayType.LEFT_RIGHT,
        loop: true,
        hidden: true, // ToDo enable once support is created
        label: {
          margin: 10,
          position: RfLib.UI.RelativePosition.RIGHT,
          labelsize: {
            w: 300,
            h: RfLib.UI_TEXT_LABEL
          },
          text: mod.Message("ui.airVehicles")
        }
      }, (c, s, p) => new RfLib.UI.Components.EnumInputComponent(c, s, p));

      // Right container
      let rightside = new RfLib.UI.Components.ContainerComponent({
        name: "setup_rightside",
        anchor: mod.UIAnchor.TopRight,
        bounds: {
          x: 0,
          y: 60,
          w: screen.innerSize().w / 3 - 50,
          h: screen.innerSize().h - 200
        },
        flex: {
          gap: RfLib.UI_TEXT / 2
        }
      }, screen);

      rightside.addChild<RfLib.UI.Components.TextComponentConfigurationPartial>({
        name: "setup_rightside_title",
        bounds: {
          x: 0,
          y: 0,
          w: 0,
          h: RfLib.UI_TEXT_SUBTITLE + (RfLib.UI_TEXT_SUBTITLE / 4)
        },
        size: RfLib.UI_TEXT_SUBTITLE,
        text: mod.Message("ui.objectivesEnabled")
      }, (c, s, p) => new RfLib.UI.Components.TextComponent(c, s, p));

      for (let key of Objectives.ObjectiveTypes) {
        if (key === "captureVehicle" || key === "hack") continue; // ToDo temporary skip

        let objectiveCheckbox = rightside.addChild<RfLib.UI.Components.CheckboxButtonComponentConfigurationPartial>({
          name: "setup_objective_" + key,
          bounds: {
            x: 0,
            y: 0,
            w: RfLib.UI_TEXT_LABEL,
            h: RfLib.UI_TEXT_LABEL
          },
          checked: Objectives.ObjectiveTypeSettings[key as Objectives.ObjectiveType].enabled,
          label: {
            margin: 10,
            position: RfLib.UI.RelativePosition.RIGHT,
            labelsize: {
              w: 500,
              h: RfLib.UI_TEXT_LABEL
            },
            text: mod.Message("objective." + key)
          }
        }, (c, s, p) => new RfLib.UI.Components.CheckboxButtonComponent(c, s, p)) as RfLib.UI.Components.CheckboxButtonComponent;

        objectiveCheckbox.onChange((checked, player) => Objectives.ObjectiveTypeSettings[key as Objectives.ObjectiveType].enabled = checked);
      }

      new RfLib.UI.Components.TextComponent({
        name: "setup_infolink",
        bounds: {
          x: 0, y: 60, w: screen.innerSize().w, h: RfLib.UI_TEXT
        },
        text: mod.Message("ui.infolink", "github", "discord"),
        anchor: mod.UIAnchor.BottomRight,
        size: RfLib.UI_TEXT,
        textAnchor: mod.UIAnchor.BottomRight
      }, screen);

      // Bottom Button
      new RfLib.UI.Components.DecoratedButtonComponent({
        name: "setup_start",
        anchor: mod.UIAnchor.BottomCenter,
        bounds: {
          x: 0,
          y: 50,
          w: 240,
          h: 80
        },
        enabled: true,
        text: {
          text: mod.Message("ui.setup.start"),
          textAnchor: mod.UIAnchor.Center
        }
      }, screen).onClick(() => {
        Mission.startMission(eventPlayer);
      });

      return screen;
    });

    if (createdScreen != null) createdScreen.open();
  }
}

export function OnPlayerEnterAreaTrigger(player: mod.Player, trigger: mod.AreaTrigger) {
  let key = mod.GetObjId(trigger);

  let objective = Mission.missionObjectives.find(e => e.getKey() === key);
  if (objective) {
    objective.playerAreaTriggerEnter(player);
  }
}

export function OnPlayerExitAreaTrigger(player: mod.Player, trigger: mod.AreaTrigger) {
  let key = mod.GetObjId(trigger);

  let objective = Mission.missionObjectives.find(e => e.getKey() === key);
  if (objective) {
    objective.playerAreaTriggerExit(player);
  }
}

/*export async function OnSpawnerSpawned(player: mod.Player, spawner: mod.Spawner){
 
}*/

export async function OnVehicleSpawned(vehicle: mod.Vehicle) {
  await mod.Wait(0.1);
  let spawnedForObjective = null;
  let isReinforcement = false;

  // Handle vehicle spawn in objective
  for (let objective of Mission.missionObjectives) {
    let spawnerId = objective.vehicleSpawnedForThisObjective(vehicle);
    if (spawnerId >= 0) {
      objective.setupVehicle(vehicle, spawnerId);
      spawnedForObjective = objective.getKey();
      break;
    }
  }

  // Vehicle was spawned outside of an objective, check if an objective is waiting for a vehicle
  if (!spawnedForObjective) {
    let pos = mod.GetVehicleState(vehicle, mod.VehicleStateVector.VehiclePosition);
    let closestDistance = null;
    let objectiveRequiringVehicleIndex = -1;
    for (let i = 0; i < Mission.ObjectivesRequiringVehiclesFromExternal.length; i++) {
      let currentObjective = Mission.ObjectivesRequiringVehiclesFromExternal[i];
      let distance = mod.DistanceBetween(pos, currentObjective.position);
      if (distance <= 25 && (closestDistance === null || distance < closestDistance)) {
        closestDistance = distance;
        objectiveRequiringVehicleIndex = i;
      }
    }

    if (objectiveRequiringVehicleIndex >= 0) {
      let objective = Mission.missionObjectives.find(e => e.getKey() === Mission.ObjectivesRequiringVehiclesFromExternal[objectiveRequiringVehicleIndex].objectiveId);
      if (objective) {
        objective.setupVehicle(vehicle);
        spawnedForObjective = objective.getKey();
        isReinforcement = true;
      }

      Mission.ObjectivesRequiringVehiclesFromExternal.splice(objectiveRequiringVehicleIndex, 1);
    }
  }

  // Check if vehicle requires crew and if yes spawn it
  if (spawnedForObjective != null) {
    Mission.vehicleSpawner.handleVehicleCrewRequirement(vehicle, spawnedForObjective, isReinforcement);
  }
}

export async function OnSpawnerSpawned(player: mod.Player, spawner: mod.Spawner) {
  await mod.Wait(0.1);

  let spawnerId = mod.GetObjId(spawner);

  // Setup for mission
  Mission.setupEnemy(player);

  // Crew spawner
  if (spawnerId === NodeList.NODE_ENEMY_CREW_SPAWNER) {
    Mission.vehicleSpawner.handleCrewSpawn(player);
    return;
  }

  // Reinforcement spawn
  if (spawnerId >= NodeList.NODE_REINFORCMENT_INFANTRY_SPAWNER_START && spawnerId <= NodeList.NODE_REINFORCMENT_INFANTRY_SPAWNER_START) {
    let objectiveInfoIndex = Mission.ObjectiveRequiringReinforcements.findIndex(e => e.spawner === spawnerId);
    let objectiveInfo = Mission.ObjectiveRequiringReinforcements[objectiveInfoIndex];
    if (!objectiveInfo) {
      RfLib.Log.log("OnSpawnerSpawned()", "No objective requiring reinforcements from spawner \# found", spawnerId);
      mod.Kill(player);
      return;
    }
    Mission.ObjectiveRequiringReinforcements.splice(objectiveInfoIndex, 1);

    let objective = Mission.missionObjectives.find(e => e.getKey() === objectiveInfo.objectiveId);
    if (objective) {
      let soldier = new AI.Enemy.DefaultSoldier(player, AI.Enemy.Type.REINFORCMENT, objective.getSpawnerType(spawnerId));
      objective.setupEnemy(soldier)
      Mission.registerSoldier(soldier);
    } else {
      RfLib.Log.log("OnSpawnerSpawned()", "Reinforcement enemy \# spawned for objective that does not exist \#", mod.GetObjId(player), objectiveInfo.objectiveId)
    }
    return;
  }

  // Check for Objective population spawn: if found, setup for objective
  let objectiveId = Math.floor(spawnerId / 100) * 100;
  let objective = Mission.missionObjectives.find(e => e.getKey() === objectiveId);
  if (objective) {
    let soldier = new AI.Enemy.DefaultSoldier(player, AI.Enemy.Type.POPULATION, objective.getSpawnerType(spawnerId));
    objective.setupEnemy(soldier)
    Mission.registerSoldier(soldier);
  } else {
    RfLib.Log.log("OnSpawnerSpawned()", "Enemy on spawner \# spawned for objective that does not exist \#", spawnerId, objectiveId);
  }
}

export function OnAIMoveToSucceeded(player: mod.Player) {
  let playerId = mod.GetObjId(player);

  if (playerId in Mission.globalEnemyList) {
    Mission.globalEnemyList[playerId].OnMoveToSucceeded();
  }
}

export function OnAIMoveToFailed(player: mod.Player) {
  let playerId = mod.GetObjId(player);

  if (playerId in Mission.globalEnemyList) {
    Mission.globalEnemyList[playerId].OnMoveToFailed();
  }
}

export function OnPlayerDied(player: mod.Player, eventOtherPlayer: mod.Player, eventDeathType: mod.DeathType, eventWeaponUnlock: mod.WeaponUnlock) {
  // Ignore humans
  if (!mod.IsPlayerValid(player)) return;

  let isHuman = !mod.GetSoldierState(player, mod.SoldierStateBool.IsAISoldier);

  let id = mod.GetObjId(player);
  let deathByHuman = !mod.GetSoldierState(eventOtherPlayer, mod.SoldierStateBool.IsAISoldier);

  if (isHuman) {
    Object.values(Mission.globalEnemyList).forEach(e => e.OnHumanDeath(player));

  } else {
    // Trigger on death
    if (deathByHuman && id in Mission.globalEnemyList) Mission.globalEnemyList[id].OnDeath(eventOtherPlayer);

    // Remove from global list
    if (id in Mission.globalEnemyList) delete Mission.globalEnemyList[id];

    // Check if belongs to an objective
    let objective = Mission.missionObjectives.find(e => e.getEnemyIds().includes(id));
    if (objective) {
      objective.enemyDied(player);
    }
  }
}

export function OnPlayerDamaged(player: mod.Player, eventOtherPlayer: mod.Player, eventDeathType: mod.DeathType, eventWeaponUnlock: mod.WeaponUnlock) {
  // Ignore humans
  if (!mod.IsPlayerValid(player) || !mod.GetSoldierState(player, mod.SoldierStateBool.IsAISoldier)) return;

  let id = mod.GetObjId(player);
  let hurtByHuman = !mod.GetSoldierState(eventOtherPlayer, mod.SoldierStateBool.IsAISoldier);

  if (hurtByHuman && id in Mission.globalEnemyList) Mission.globalEnemyList[id].OnDamage(eventOtherPlayer);
}


export function OnPlayerDeployed(player: mod.Player) {
  if (!mod.GetSoldierState(player, mod.SoldierStateBool.IsAISoldier)) {
    mod.Wait(2).then(() => {
      mod.DisplayHighlightedWorldLogMessage(mod.Message("starthint"), player);
    });
  }
}


// #endregion Events

// #endregion Main