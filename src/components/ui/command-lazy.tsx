import { lazy } from "react";

// cmdk is only needed once a searchable picker is opened, so it loads then.
const load = () => import("@/components/ui/command");

const Command = lazy(async () => ({ default: (await load()).Command }));
const CommandInput = lazy(async () => ({ default: (await load()).CommandInput }));
const CommandList = lazy(async () => ({ default: (await load()).CommandList }));
const CommandEmpty = lazy(async () => ({ default: (await load()).CommandEmpty }));
const CommandGroup = lazy(async () => ({ default: (await load()).CommandGroup }));
const CommandItem = lazy(async () => ({ default: (await load()).CommandItem }));

export { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem };
