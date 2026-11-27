"use client";
import { createContext, useContext } from "react";
import { site } from "@/config/site";

const Ctx = createContext<string>(site.email);
export const ContactProvider = ({ email, children }: { email: string; children: React.ReactNode }) => <Ctx.Provider value={email}>{children}</Ctx.Provider>;
export const useContactEmail = () => useContext(Ctx);
