/*
 * Copyright 2022 SpinalCom - www.spinalcom.com
 * 
 * This file is part of SpinalCore.
 * 
 * Please read all of the following terms and conditions
 * of the Free Software license Agreement ("Agreement")
 * carefully.
 * 
 * This Agreement is a legally binding contract between
 * the Licensee (as defined below) and SpinalCom that
 * sets forth the terms and conditions that govern your
 * use of the Program. By installing and/or using the
 * Program, you agree to abide by all the terms and
 * conditions stated or referenced herein.
 * 
 * If you do not agree to abide by these terms and
 * conditions, do not demonstrate your acceptance and do
 * not install or use the Program.
 * You should have received a copy of the license along
 * with this file. If not, see
 * <http://resources.spinalcom.com/licenses.pdf>.
 */

import { AppService } from "./services";
import { IApp } from "./interfaces";

/**
 * Building apps matching the micro-apps of spinal-env-pam-apps-portail
 * (one entry per folder of micro-apps/, admin apps excepted).
 * packageName must be the micro-app folder name: the portal loads /micro-apps/<packageName>.
 */
const BUILDING_APPS: IApp[] = [
    {
        "name": "Building bilan energy",
        "icon": "mdi-view-dashboard",
        "description": "Application Building bilan energy (building-bilan-energy)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": false,
        "packageName": "building-bilan-energy"
    },
    {
        "name": "Building spinal board",
        "icon": "mdi-view-dashboard",
        "description": "Application Building spinal board (building-spinal-board)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": true,
        "packageName": "building-spinal-board"
    },
    {
        "name": "Building spinal board commissioning",
        "icon": "mdi-view-dashboard",
        "description": "Application Building spinal board commissioning (building-spinal-board-commissioning)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": false,
        "packageName": "building-spinal-board-commissioning"
    },
    {
        "name": "Energy spinal board",
        "icon": "mdi-view-dashboard",
        "description": "Application Energy spinal board (energy-spinal-board)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": true,
        "packageName": "energy-spinal-board"
    },
    {
        "name": "Gmao spinal board",
        "icon": "mdi-view-dashboard",
        "description": "Application Gmao spinal board (gmao-spinal-board)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": true,
        "packageName": "gmao-spinal-board"
    },
    {
        "name": "Occupation spinal board",
        "icon": "mdi-view-dashboard",
        "description": "Application Occupation spinal board (occupation-spinal-board)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": true,
        "packageName": "occupation-spinal-board"
    },
    {
        "name": "Patrimony spinal board",
        "icon": "mdi-view-dashboard",
        "description": "Application Patrimony spinal board (patrimony-spinal-board)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": true,
        "packageName": "patrimony-spinal-board"
    },
    {
        "name": "Patrimony spinal twin water",
        "icon": "mdi-home-analytics",
        "description": "Application Patrimony spinal twin water (patrimony-spinal-twin-water)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": true,
        "packageName": "patrimony-spinal-twin-water"
    },
    {
        "name": "Comissioning v1",
        "icon": "mdi-cube-outline",
        "description": "Application Comissioning v1 (spinal-app-viewer-comissioning-v1)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-comissioning-v1"
    },
    {
        "name": "Description (spinal-app-viewer-description)",
        "icon": "mdi-cube-outline",
        "description": "Application Description (spinal-app-viewer-description)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-description"
    },
    {
        "name": "Equipment",
        "icon": "mdi-cube-outline",
        "description": "Application Equipment (spinal-app-viewer-equipment)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-equipment"
    },
    {
        "name": "Insight",
        "icon": "mdi-cube-outline",
        "description": "Application Insight (spinal-app-viewer-insight)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-insight"
    },
    {
        "name": "LO telecommande",
        "icon": "mdi-cube-outline",
        "description": "Application LO telecommande (spinal-app-viewer-LO-telecommande)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-LO-telecommande"
    },
    {
        "name": "LO telecommande cuisine",
        "icon": "mdi-cube-outline",
        "description": "Application LO telecommande cuisine (spinal-app-viewer-LO-telecommande_cuisine)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-LO-telecommande_cuisine"
    },
    {
        "name": "LO telecommande sal",
        "icon": "mdi-cube-outline",
        "description": "Application LO telecommande sal (spinal-app-viewer-LO-telecommande_sal)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-LO-telecommande_sal"
    },
    {
        "name": "LO telecommande salon3",
        "icon": "mdi-cube-outline",
        "description": "Application LO telecommande salon3 (spinal-app-viewer-LO-telecommande_salon3)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-LO-telecommande_salon3"
    },
    {
        "name": "Nomenclature (spinal-app-viewer-nomenclature)",
        "icon": "mdi-cube-outline",
        "description": "Application Nomenclature (spinal-app-viewer-nomenclature)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-nomenclature"
    },
    {
        "name": "Sample",
        "icon": "mdi-cube-outline",
        "description": "Application Sample (spinal-app-viewer-sample)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-sample"
    },
    {
        "name": "Space",
        "icon": "mdi-cube-outline",
        "description": "Application Space (spinal-app-viewer-space)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-space"
    },
    {
        "name": "Space assignation",
        "icon": "mdi-cube-outline",
        "description": "Application Space assignation (spinal-app-viewer-space-assignation)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-space-assignation"
    },
    {
        "name": "Tickets",
        "icon": "mdi-cube-outline",
        "description": "Application Tickets (spinal-app-viewer-tickets)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-app-viewer-tickets"
    },
    {
        "name": "Board bilan occupation",
        "icon": "mdi-view-dashboard",
        "description": "Application Board bilan occupation (spinal-board-bilan-occupation)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": false,
        "packageName": "spinal-board-bilan-occupation"
    },
    {
        "name": "Context group",
        "icon": "mdi-cube-outline",
        "description": "Application Context group (spinal-context-group)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-context-group"
    },
    {
        "name": "Insights",
        "icon": "mdi-cube-outline",
        "description": "Application Insights (spinal-env-pam-insights)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-insights"
    },
    {
        "name": "Insights2",
        "icon": "mdi-cube-outline",
        "description": "Application Insights2 (spinal-env-pam-insights2)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-insights2"
    },
    {
        "name": "Tickets2",
        "icon": "mdi-cube-outline",
        "description": "Application Tickets2 (spinal-env-pam-tickets2)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-tickets2"
    },
    {
        "name": "Viewer",
        "icon": "mdi-cube-outline",
        "description": "Application Viewer (spinal-env-pam-viewer)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer"
    },
    {
        "name": "Description (spinal-env-pam-viewer-app-description)",
        "icon": "mdi-cube-outline",
        "description": "Application Description (spinal-env-pam-viewer-app-description)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-description"
    },
    {
        "name": "Network (spinal-env-pam-viewer-app-network)",
        "icon": "mdi-cube-outline",
        "description": "Application Network (spinal-env-pam-viewer-app-network)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-network"
    },
    {
        "name": "Nomenclature (spinal-env-pam-viewer-app-nomenclature)",
        "icon": "mdi-cube-outline",
        "description": "Application Nomenclature (spinal-env-pam-viewer-app-nomenclature)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-nomenclature"
    },
    {
        "name": "Sample edited",
        "icon": "mdi-cube-outline",
        "description": "Application Sample edited (spinal-env-pam-viewer-app-sample-edited)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-sample-edited"
    },
    {
        "name": "Sample master",
        "icon": "mdi-cube-outline",
        "description": "Application Sample master (spinal-env-pam-viewer-app-sample-master)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-sample-master"
    },
    {
        "name": "Sample master2",
        "icon": "mdi-cube-outline",
        "description": "Application Sample master2 (spinal-env-pam-viewer-app-sample-master2)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-sample-master2"
    },
    {
        "name": "Sample new",
        "icon": "mdi-cube-outline",
        "description": "Application Sample new (spinal-env-pam-viewer-app-sample-new)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-sample-new"
    },
    {
        "name": "Telecommande",
        "icon": "mdi-cube-outline",
        "description": "Application Telecommande (spinal-env-pam-viewer-app-telecommande)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-env-pam-viewer-app-telecommande"
    },
    {
        "name": "Viewer network",
        "icon": "mdi-cube-outline",
        "description": "Application Viewer network (spinal-pam-viewer-network)",
        "tags": [
                "BÂTIMENT",
                "VIEWER"
        ],
        "categoryName": "Viewer",
        "groupName": "Viewer",
        "hasViewer": true,
        "packageName": "spinal-pam-viewer-network"
    },
    {
        "name": "Abstract",
        "icon": "mdi-home-analytics",
        "description": "Application Abstract (spinal-twin-abstract)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-abstract"
    },
    {
        "name": "Air quality",
        "icon": "mdi-home-analytics",
        "description": "Application Air quality (spinal-twin-air-quality)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-air-quality"
    },
    {
        "name": "Air quality v2",
        "icon": "mdi-home-analytics",
        "description": "Application Air quality v2 (spinal-twin-air-quality-v2)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-air-quality-v2"
    },
    {
        "name": "Autoconsommation",
        "icon": "mdi-home-analytics",
        "description": "Application Autoconsommation (spinal-twin-autoconsommation)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-autoconsommation"
    },
    {
        "name": "Bilan co2",
        "icon": "mdi-home-analytics",
        "description": "Application Bilan co2 (spinal-twin-bilan-co2)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-bilan-co2"
    },
    {
        "name": "Commissioning",
        "icon": "mdi-home-analytics",
        "description": "Application Commissioning (spinal-twin-commissioning)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": true,
        "packageName": "spinal-twin-commissioning"
    },
    {
        "name": "Energy",
        "icon": "mdi-home-analytics",
        "description": "Application Energy (spinal-twin-energy)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-energy"
    },
    {
        "name": "Energy production",
        "icon": "mdi-home-analytics",
        "description": "Application Energy production (spinal-twin-energy-production)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-energy-production"
    },
    {
        "name": "Gain en emission de CO2",
        "icon": "mdi-home-analytics",
        "description": "Application Gain en emission de CO2 (spinal-twin-gain-en-emission-de-CO2)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-gain-en-emission-de-CO2"
    },
    {
        "name": "Heating",
        "icon": "mdi-home-analytics",
        "description": "Application Heating (spinal-twin-heating)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-heating"
    },
    {
        "name": "Hygrometry rate",
        "icon": "mdi-home-analytics",
        "description": "Application Hygrometry rate (spinal-twin-hygrometry-rate)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-hygrometry-rate"
    },
    {
        "name": "Lighting",
        "icon": "mdi-home-analytics",
        "description": "Application Lighting (spinal-twin-lighting)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-lighting"
    },
    {
        "name": "Maintenance",
        "icon": "mdi-home-analytics",
        "description": "Application Maintenance (spinal-twin-maintenance)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": true,
        "packageName": "spinal-twin-maintenance"
    },
    {
        "name": "Maintenance indicator",
        "icon": "mdi-home-analytics",
        "description": "Application Maintenance indicator (spinal-twin-maintenance-indicator)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-maintenance-indicator"
    },
    {
        "name": "Maintenance indicator patrimonial",
        "icon": "mdi-home-analytics",
        "description": "Application Maintenance indicator patrimonial (spinal-twin-maintenance-indicator-patrimonial)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-maintenance-indicator-patrimonial"
    },
    {
        "name": "Network (spinal-twin-network)",
        "icon": "mdi-home-analytics",
        "description": "Application Network (spinal-twin-network)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": true,
        "packageName": "spinal-twin-network"
    },
    {
        "name": "Occupation",
        "icon": "mdi-home-analytics",
        "description": "Application Occupation (spinal-twin-occupation)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-occupation"
    },
    {
        "name": "Occupation rate",
        "icon": "mdi-home-analytics",
        "description": "Application Occupation rate (spinal-twin-occupation-rate)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-occupation-rate"
    },
    {
        "name": "Occupation floor",
        "icon": "mdi-home-analytics",
        "description": "Application Occupation floor (spinal-twin-occupation_floor)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-occupation_floor"
    },
    {
        "name": "Ocs parking",
        "icon": "mdi-home-analytics",
        "description": "Application Ocs parking (spinal-twin-ocs-parking)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-ocs-parking"
    },
    {
        "name": "Standard energy fluids",
        "icon": "mdi-home-analytics",
        "description": "Application Standard energy fluids (spinal-twin-standard-energy-fluids)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-standard-energy-fluids"
    },
    {
        "name": "Standard occupancy Rate",
        "icon": "mdi-home-analytics",
        "description": "Application Standard occupancy Rate (spinal-twin-standard-occupancyRate)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-standard-occupancyRate"
    },
    {
        "name": "Ticket list",
        "icon": "mdi-home-analytics",
        "description": "Application Ticket list (spinal-twin-ticket-list)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-ticket-list"
    },
    {
        "name": "Water",
        "icon": "mdi-home-analytics",
        "description": "Application Water (spinal-twin-water)",
        "tags": [
                "BÂTIMENT",
                "JUMEAU NUMÉRIQUE"
        ],
        "categoryName": "Jumeau numérique",
        "groupName": "Jumeau numérique",
        "hasViewer": false,
        "packageName": "spinal-twin-water"
    },
    {
        "name": "Test spinal board",
        "icon": "mdi-view-dashboard",
        "description": "Application Test spinal board (test-spinal-board)",
        "tags": [
                "BÂTIMENT",
                "TABLEAUX DE BORD"
        ],
        "categoryName": "Tableaux de bord",
        "groupName": "Tableaux de bord",
        "hasViewer": true,
        "packageName": "test-spinal-board"
    }
];

/**
 * Creates the building apps that do not exist yet.
 * An app is skipped when a building app with the same packageName or name already exists,
 * so apps renamed or edited from the admin are left untouched.
 */
export async function createDefaultBuildingApps() {
    const appService = AppService.getInstance();
    const existing = await appService.getAllBuildingApps();
    const packages = new Set(existing.map(node => node.info.get().packageName).filter(Boolean));
    const names = new Set(existing.map(node => node.getName().get().toLowerCase()));

    const created = [];
    for (const app of BUILDING_APPS) {
        if (packages.has(app.packageName) || names.has(app.name.toLowerCase())) continue;
        created.push(await appService.createBuildingApp(app));
    }
    return created;
}
