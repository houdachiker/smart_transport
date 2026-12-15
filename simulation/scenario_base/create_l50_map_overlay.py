"""Generate the SUMO GUI overlay for the L50 route and studied stops.

Run from this directory after rebuilding the SUMO network:
    py create_l50_map_overlay.py
"""
import argparse
import os
import sys
import xml.etree.ElementTree as ET


L50_LINE = "L50"
STUDIED_STOPS = {
    "-12186575494": (1, "Complexe Mohammed V"),
    "3843049028": (2, "Lycée Ibn Tofail"),
    "-10222392806": (3, "112 Bd d'Anfa"),
    "-10222392803": (4, "Rue Washington"),
}


def load_sumolib():
    sumo_home = os.environ.get("SUMO_HOME")
    if not sumo_home:
        raise RuntimeError("SUMO_HOME must point to the SUMO installation.")
    tools = os.path.join(sumo_home, "tools")
    if tools not in sys.path:
        sys.path.insert(0, tools)
    import sumolib

    return sumolib


def make_overlay(network_path, ptlines_path, stops_path, output_path):
    sumolib = load_sumolib()
    network = sumolib.net.readNet(network_path)
    ptlines = ET.parse(ptlines_path).getroot()
    stops = ET.parse(stops_path).getroot()

    line = next(
        (element for element in ptlines.findall("ptLine")
         if element.get("line") == L50_LINE),
        None,
    )
    if line is None:
        raise ValueError(f"PT line {L50_LINE} was not found in {ptlines_path}.")

    root = ET.Element(
        "additional",
        {
            "xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
            "xsi:noNamespaceSchemaLocation": "http://sumo.dlr.de/xsd/additional_file.xsd",
        },
    )

    route_edges = line.find("route").get("edges").split()
    for index, edge_id in enumerate(route_edges):
        edge = network.getEdge(edge_id)
        shape = " ".join(f"{x:.2f},{y:.2f}" for x, y in edge.getLane(0).getShape())
        ET.SubElement(
            root,
            "poly",
            {
                "id": f"l50-route-{index}",
                "name": "Trajet L50",
                "type": "L50 - trajet étudié",
                "color": "0,0.85,1,0.9",
                "layer": "100",
                "fill": "false",
                "lineWidth": "5",
                "shape": shape,
            },
        )

    for stop in stops.findall("busStop"):
        stop_id = stop.get("id")
        if stop_id not in STUDIED_STOPS:
            continue
        number, name = STUDIED_STOPS[stop_id]
        start = float(stop.get("startPos", "0"))
        end = float(stop.get("endPos", str(start)))
        ET.SubElement(
            root,
            "poi",
            {
                "id": f"l50-stop-{number}",
                "name": f"{number}. {name}",
                "type": "L50 - arrêt étudié",
                "color": "1,0.55,0,1",
                "layer": "110",
                "icon": "pin",
                "lane": stop.get("lane"),
                "pos": f"{(start + end) / 2:.2f}",
                "friendlyPos": "true",
                "width": "18",
                "height": "18",
            },
        )

    ET.indent(root, space="    ")
    tree = ET.ElementTree(root)
    tree.write(output_path, encoding="utf-8", xml_declaration=True)
    print(f"Overlay L50 écrit dans {output_path}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--network", default="osm.net.xml.gz")
    parser.add_argument("--ptlines", default="osm_ptlines.xml")
    parser.add_argument("--stops", default="osm_stops.add.xml")
    parser.add_argument("--output", default="l50_map_overlay.add.xml")
    args = parser.parse_args()
    make_overlay(args.network, args.ptlines, args.stops, args.output)


if __name__ == "__main__":
    main()
