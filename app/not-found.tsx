import type { Metadata } from "next";
import Pond from "@/components/Pond";

export const metadata: Metadata = { title: "Not found · Evan Lei" };

export default function NotFound() {
  return (
    <>
      <Pond />
      <main className="not-found">
        <section className="card">
          <h1>404</h1>
          <p>This page doesn&apos;t exist.</p>
          <div className="links center">
            <a className="btn" href="/">back home</a>
          </div>
        </section>
      </main>
    </>
  );
}
